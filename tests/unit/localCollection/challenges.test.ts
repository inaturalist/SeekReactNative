import { waitFor } from "@testing-library/react-native";
import Realm from "realm";

import {
  challenge,
  challenges,
  challengesCompletedInYear,
  checkForChallengesCompleted,
  checkNumberOfChallengesCompleted,
  fetchAllObservedTaxaIds,
  latestIncompleteChallenge,
  observationsSinceStart,
  recalculateChallenges,
  setupChallenges,
  startChallenge,
  watchChallenges,
} from "../../../localCollection/challenges";
import realmConfig from "../../../localCollection/models";
import type { ChallengePOJO } from "../../../localCollection/models/ChallengeRealm";
import ChallengeRealm from "../../../localCollection/models/ChallengeRealm";
import ObservationRealm from "../../../localCollection/models/ObservationRealm";
import TaxonRealm from "../../../localCollection/models/TaxonRealm";
import { checkIfChallengeAvailable } from "../../../utility/dateHelpers";
import { getChallengesCompleted, setChallengeProgress, setChallengesCompleted } from "../../../utility/deviceSettings";
import challengesDict from "../../../utility/dictionaries/challengesDict";

// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

let realm: Realm;

const addChallenge = ( index: number, availableDate: Date, percentComplete = 0 ) => realm.write( () => {
  realm.create( ChallengeRealm, {
    name: `challenge-${index}`,
    index,
    availableDate,
    percentComplete,
    // a background recount divides by it
    totalSpecies: 10,
    startedDate: percentComplete > 0 ? new Date( "2024-01-01" ) : null,
    action: "action",
    logo: "logo",
    sponsorName: "Seek",
    secondLogo: "logo",
    badgeName: "badge",
  } );
} );

const addObservation = ( id: number, date: Date ) => realm.write( () => {
  const taxon = realm.create( TaxonRealm, { id, name: `taxon-${id}`, iconicTaxonId: 3, ancestorIds: [] } );
  realm.create( ObservationRealm, { uuidString: `uuid-${id}`, date, taxon } );
} );

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
  addChallenge( 0, new Date( "2024-01-01" ), 100 );
  addChallenge( 2, new Date( "2024-03-01" ), 100 );
  addChallenge( 1, new Date( "2024-02-01" ), 40 );
} );

afterAll( () => realm.close() );

describe( "challenges", () => {
  it( "returns plain challenges, oldest first", async () => {
    const result = await challenges();

    expect( result.map( ( c ) => c.index ) ).toEqual( [0, 1, 2] );
    expect( result[0] ).not.toBeInstanceOf( Realm.Object );
  } );
} );

describe( "challengesCompletedInYear", () => {
  it( "returns plain challenges completed in the year, oldest first", async () => {
    realm.write( () => {
      const byIndex = ( index: number ) => realm.objects( ChallengeRealm ).filtered( "index == $0", index )[0];
      byIndex( 2 ).completedDate = new Date( 2024, 4, 1 );
      byIndex( 0 ).completedDate = new Date( 2024, 2, 1 );
      byIndex( 1 ).completedDate = new Date( 2025, 0, 1 );
    } );

    const result = await challengesCompletedInYear( 2024 );

    expect( result.map( ( c ) => c.index ) ).toEqual( [0, 2] );
    expect( result[0] ).not.toBeInstanceOf( Realm.Object );
  } );
} );

describe( "challenge", () => {
  it( "finds a challenge by index, or null", async () => {
    expect( ( await challenge( 1 ) )?.name ).toBe( "challenge-1" );
    expect( await challenge( 99 ) ).toBeNull();
  } );
} );

describe( "latestIncompleteChallenge", () => {
  it( "skips completed challenges", async () => {
    expect( ( await latestIncompleteChallenge() )?.index ).toBe( 1 );
  } );

  it( "is null once every challenge is complete", async () => {
    realm.write( () => {
      realm.objects( ChallengeRealm ).forEach( ( c ) => { c.percentComplete = 100; } );
    } );

    expect( await latestIncompleteChallenge() ).toBeNull();
  } );
} );

describe( "startChallenge", () => {
  it( "has started the challenge with no progress when it resolves", async () => {
    addChallenge( 3, new Date( "2024-04-01" ) );

    await startChallenge( 3 );

    const started = await challenge( 3 );
    expect( started?.startedDate ).toBeInstanceOf( Date );
    // it has one mission
    expect( started?.numbersObserved ).toEqual( [0] );
  } );
} );

describe( "observationsSinceStart", () => {
  it( "returns observations from the start date on, oldest first", async () => {
    addObservation( 1, new Date( "2024-05-01" ) );
    addObservation( 2, new Date( "2023-12-31" ) );
    addObservation( 3, new Date( "2024-01-01" ) );

    const result = await observationsSinceStart( { startedDate: new Date( "2024-01-01" ) } );

    expect( result.map( ( o ) => o.taxon?.id ) ).toEqual( [3, 1] );
  } );

  it( "returns nothing for a challenge not started", async () => {
    addObservation( 1, new Date( "2024-05-01" ) );

    expect( await observationsSinceStart( { startedDate: null } ) ).toEqual( [] );
  } );
} );

describe( "watchChallenges", () => {
  const nextCall = ( onChange: jest.Mock ) => new Promise<ChallengePOJO[]>( ( resolve ) => {
    onChange.mockImplementationOnce( resolve );
  } );

  it( "sends the challenges newest first, then again after each change, until unsubscribed", async () => {
    const onChange = jest.fn();
    let next = nextCall( onChange );
    const unsubscribe = watchChallenges( onChange, jest.fn() );

    expect( ( await next ).map( ( c ) => c.index ) ).toEqual( [2, 1, 0] );

    next = nextCall( onChange );
    addChallenge( 3, new Date( "2024-04-01" ) );
    expect( ( await next ).map( ( c ) => c.index ) ).toEqual( [3, 2, 1, 0] );

    unsubscribe();
    addChallenge( 4, new Date( "2024-05-01" ) );
    await startChallenge( 4 );
    expect( onChange ).toHaveBeenCalledTimes( 2 );
  } );

  it( "says so when it can't open the local collection", async () => {
    jest.spyOn( Realm, "open" ).mockImplementationOnce( () => Promise.reject( new Error( "Realm is corrupted" ) ) as never );
    const onChange = jest.fn();

    await new Promise<void>( ( resolve ) => { watchChallenges( onChange, resolve ); } );

    expect( onChange ).not.toHaveBeenCalled();
  } );
} );

describe( "recalculateChallenges", () => {
  it( "recounts a started challenge from the observations since it started", async () => {
    // challenge 0 has one mission: 10 species of any kind
    realm.write( () => {
      const started = realm.objects( ChallengeRealm ).filtered( "index == 0" )[0];
      started.percentComplete = 0;
    } );
    addObservation( 1, new Date( "2023-12-01" ) );
    addObservation( 2, new Date( "2024-02-01" ) );
    addObservation( 3, new Date( "2024-03-01" ) );

    await recalculateChallenges();

    expect( await challenge( 0 ) ).toMatchObject( { numbersObserved: [2], percentComplete: 20 } );
  } );
} );

describe( "setupChallenges", () => {
  it( "creates every challenge already available", async () => {
    realm.write( () => realm.deleteAll() );

    await setupChallenges( false );

    const available = Object.values( challengesDict ).filter( ( c ) => checkIfChallengeAvailable( c.availableDate ) );
    expect( await challenges() ).toHaveLength( available.length );
  } );
} );

describe( "checkNumberOfChallengesCompleted", () => {
  it( "stores the number of challenges completed", async () => {
    setChallengesCompleted( "0" );

    checkNumberOfChallengesCompleted();

    await waitFor( async () => expect( await getChallengesCompleted() ).toBe( "2" ) );
  } );
} );

describe( "checkForChallengesCompleted", () => {
  it( "returns the plain challenge completed since the count was stored and the one in progress", async () => {
    setChallengesCompleted( "1" );
    await setChallengeProgress( 1 );

    const { challengeComplete, challengeInProgress } = await checkForChallengesCompleted();

    expect( challengeComplete?.percentComplete ).toBe( 100 );
    expect( challengeComplete ).not.toBeInstanceOf( Realm.Object );
    expect( challengeInProgress?.index ).toBe( 1 );
  } );

  it( "returns nothing new when no more challenges were completed", async () => {
    setChallengesCompleted( "2" );
    await setChallengeProgress( "none" );

    expect( await checkForChallengesCompleted() ).toEqual( { challengeComplete: null, challengeInProgress: null } );
  } );
} );

describe( "fetchAllObservedTaxaIds", () => {
  it( "returns every taxon id in the collection", async () => {
    addObservation( 5, new Date() );
    addObservation( 6, new Date() );

    expect( ( await fetchAllObservedTaxaIds() ).sort() ).toEqual( [5, 6] );
  } );
} );

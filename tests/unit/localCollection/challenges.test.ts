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
import { notifications } from "../../../localCollection/notifications";
import { checkIfChallengeAvailable } from "../../../utility/dateHelpers";
import { getChallengeProgress, getChallengesCompleted, setChallengeProgress, setChallengesCompleted } from "../../../utility/deviceSettings";
import challengesDict from "../../../utility/dictionaries/challengesDict";
import { setToday } from "../../helpers/setToday";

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

const addObservation = ( id: number, date: Date | null ) => realm.write( () => {
  const taxon = realm.create( TaxonRealm, { id, name: `taxon-${id}`, iconicTaxonId: 3, ancestorIds: [] } );
  realm.create( ObservationRealm, { uuidString: `uuid-${id}`, date, taxon } );
} );

const byIndex = ( index: number ) => realm.objects( ChallengeRealm ).filtered( "index == $0", index )[0];

// notifications are stored after the call that sends them resolves
const settle = async () => {
  for ( let i = 0; i < 5; i += 1 ) { await new Promise( ( resolve ) => { setImmediate( resolve ); } ); }
};
const sent = async () => {
  await settle();
  return ( await notifications() ).map( n => [n.title, n.challengeIndex] );
};

const failToOpen = () => jest.spyOn( Realm, "open" )
  .mockImplementationOnce( () => Promise.reject( new Error( "Realm is corrupted" ) ) as never );

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
  addChallenge( 0, new Date( "2024-01-01" ), 100 );
  addChallenge( 2, new Date( "2024-03-01" ), 100 );
  addChallenge( 1, new Date( "2024-02-01" ), 40 );
} );

// undoes setToday
afterEach( () => { jest.useRealTimers(); } );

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

  it( "is the newest of several", async () => {
    addChallenge( 3, new Date( "2024-04-01" ) );

    expect( ( await latestIncompleteChallenge() )?.index ).toBe( 3 );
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

  it( "says so when there is no such challenge", async () => {
    const error = jest.spyOn( console, "log" ).mockImplementation();

    await startChallenge( 99 );

    expect( error ).toHaveBeenCalledWith(
      "[DEBUG] Failed to start challenge: ",
      expect.objectContaining( { message: "Invariant violation: challenge 99 is in the collection" } )
    );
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

  it( "returns nothing for a challenge not started, not even an observation without a date", async () => {
    addObservation( 1, new Date( "2024-05-01" ) );
    addObservation( 2, null );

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
    failToOpen();
    const onChange = jest.fn();

    await new Promise<void>( ( resolve ) => { watchChallenges( onChange, resolve ); } );

    expect( onChange ).not.toHaveBeenCalled();
  } );

  it.each( [
    ["opens", () => undefined],
    ["can't be opened", failToOpen],
  ] )( "calls nobody when unsubscribed before the local collection %s", async ( _, prepare ) => {
    prepare();
    const onChange = jest.fn();
    const onFail = jest.fn();

    watchChallenges( onChange, onFail )();
    await settle();
    addChallenge( 3, new Date( "2024-04-01" ) );
    await settle();

    expect( onChange ).not.toHaveBeenCalled();
    expect( onFail ).not.toHaveBeenCalled();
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

  it( "counts an observation at the very moment of the start, and none before or without a date", async () => {
    realm.write( () => { byIndex( 0 ).percentComplete = 0; } );
    addObservation( 1, new Date( "2023-12-31T23:59:59.999Z" ) );
    addObservation( 2, new Date( "2024-01-01T00:00:00.000Z" ) );
    addObservation( 3, null );

    await recalculateChallenges();

    expect( ( await challenge( 0 ) )?.numbersObserved ).toEqual( [1] );
  } );

  it( "sends one notification when the challenge reaches 75%, and remembers the challenge as in progress", async () => {
    await setChallengeProgress( "none" );
    // the mission takes any 10 species, of which the challenge needs only 4 here
    realm.write( () => Object.assign( byIndex( 0 ), { percentComplete: 0, totalSpecies: 4 } ) );
    const almostFinished = ["notifications.almost_finished", 0];
    const completed = ["notifications.challenge_completed", 0];

    addObservation( 1, new Date( "2024-02-01" ) );
    addObservation( 2, new Date( "2024-02-01" ) );
    await recalculateChallenges();
    expect( byIndex( 0 ).percentComplete ).toBe( 50 );
    expect( await sent() ).toEqual( [] );
    expect( await getChallengeProgress() ).toBe( 0 );

    addObservation( 3, new Date( "2024-02-01" ) );
    await recalculateChallenges();
    expect( byIndex( 0 ).percentComplete ).toBe( 75 );
    expect( await sent() ).toEqual( [almostFinished] );

    addObservation( 4, new Date( "2024-02-01" ) );
    await recalculateChallenges();
    expect( await sent() ).toEqual( [completed, almostFinished] );
  } );

  it( "doesn't remember a challenge without new progress", async () => {
    await setChallengeProgress( "none" );
    // a bird counts for both
    realm.write( () => { [0, 1].forEach( ( index ) => { byIndex( index ).percentComplete = 10; } ); } );
    addObservation( 1, new Date( "2024-02-01" ) );

    await recalculateChallenges();

    expect( [0, 1].map( index => byIndex( index ).percentComplete ) ).toEqual( [10, 10] );
    expect( await getChallengeProgress() ).toBeNull();
  } );
} );

describe( "setupChallenges", () => {
  it( "creates every challenge already available", async () => {
    realm.write( () => realm.deleteAll() );

    await setupChallenges( false );

    const available = Object.values( challengesDict ).filter( ( c ) => checkIfChallengeAvailable( c.availableDate ) );
    expect( await challenges() ).toHaveLength( available.length );
  } );

  it( "adds the challenges to come for admins only, and says so", async () => {
    realm.write( () => realm.deleteAll() );
    // the first challenges are of April and May 2019
    setToday( "2019-04-15T12:00:00Z" );

    expect( await setupChallenges( false ) ).toBe( false );
    expect( await challenges() ).toHaveLength( 1 );

    expect( await setupChallenges( true ) ).toBe( true );
    expect( await challenges() ).toHaveLength( Object.keys( challengesDict ).length );
  } );

  it( "says there are none to come once all are available, also to admins", async () => {
    setToday( "2099-01-01T12:00:00Z" );

    expect( await setupChallenges( true ) ).toBe( false );
  } );

  it( "sends one notification for the challenge of this month, and none for those before", async () => {
    realm.write( () => realm.deleteAll() );
    setToday( "2019-05-15T12:00:00Z" );

    await setupChallenges( false );
    expect( await sent() ).toEqual( [["notifications.new_challenge", 1]] );

    await setupChallenges( false );
    expect( await sent() ).toEqual( [["notifications.new_challenge", 1]] );
  } );

  it( "stores the photographer and the name of the badge, or else the usual name", async () => {
    realm.write( () => realm.deleteAll() );

    await setupChallenges( false );

    expect( await challenge( 0 ) )
      .toMatchObject( { photographer: "challenges.photographer_april", badgeName: "challenges.badge_name_april" } );
    expect( await challenge( 8 ) ).toMatchObject( { photographer: null, badgeName: "seek_challenges.badge" } );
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

  it( "returns the latest of several completed challenges, also without one in progress", async () => {
    setChallengesCompleted( "0" );
    await setChallengeProgress( "none" );
    realm.write( () => {
      byIndex( 0 ).completedDate = new Date( "2024-06-02" );
      byIndex( 2 ).completedDate = new Date( "2024-06-01" );
    } );

    const { challengeComplete, challengeInProgress } = await checkForChallengesCompleted();

    expect( challengeComplete?.index ).toBe( 0 );
    expect( challengeInProgress ).toBeNull();
  } );

  it( "returns nothing new when it can't open the local collection", async () => {
    failToOpen();

    expect( await checkForChallengesCompleted() ).toEqual( { challengeComplete: null, challengeInProgress: null } );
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

  it( "leaves out a taxon with an invalid id", async () => {
    addObservation( 5, new Date() );
    addObservation( -1, new Date() );

    expect( await fetchAllObservedTaxaIds() ).toEqual( [5] );
  } );

  it( "returns none when it can't open the local collection", async () => {
    jest.spyOn( console, "log" ).mockImplementation();
    addObservation( 5, new Date() );
    failToOpen();

    expect( await fetchAllObservedTaxaIds() ).toEqual( [] );
  } );
} );

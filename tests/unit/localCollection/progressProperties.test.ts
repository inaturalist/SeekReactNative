import * as fc from "fast-check";
import Realm from "realm";

import { checkForNewBadges, recalculateBadges, setupBadges } from "../../../localCollection/badges";
import { challenge, recalculateChallenges, setupChallenges, startChallenge } from "../../../localCollection/challenges";
import realmConfig from "../../../localCollection/models";
import BadgeRealm from "../../../localCollection/models/BadgeRealm";
import { notifications } from "../../../localCollection/notifications";
import { addToCollection } from "../../../localCollection/observations";
import missionsDict from "../../../utility/dictionaries/missionsDict";
import { taxonDictForMissions } from "../../../utility/dictionaries/taxonomyDicts";
import { parseObservationDate } from "../../../utility/observationDate";
import { makeCoordinates, makeTaxonId } from "../../factories";
import { setToday } from "../../helpers/setToday";

// When a property fails, fast-check prints { seed, path } and the shortest sequence it found.
// Pass { seed, path } to fc.assert as its second argument to replay the failure.
// The time limit ends a long search for the shortest sequence, so that the seed is printed before jest gives up.
const SEARCH = { numRuns: 50, plugins: [fc.interruptAfterTimeLimit( 40 * 1000 )] };
jest.setTimeout( 60 * 1000 );

// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

const ICONIC_TAXA = [47126, 20978, 47170, 47178, 26036, 47119, 3, 47158, 47115, 40151];
const ANIMALS = 1;
const TODAY = "2026-06-15T12:00:00Z";
const HOUR = 60 * 60 * 1000;

let realm: Realm;
let nextTaxonId: number;

beforeAll( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
} );

// undoes setToday
afterEach( () => { jest.useRealTimers(); } );

afterAll( () => realm.close() );

const startOver = () => {
  setToday( TODAY );
  nextTaxonId = 1_000_000;
  realm.write( () => realm.deleteAll() );
};

// The collection updates badges and challenges after its calls resolve, so give that time to finish
const settle = async () => {
  for ( let i = 0; i < 5; i += 1 ) { await new Promise( ( resolve ) => { setImmediate( resolve ); } ); }
};

// The user sees a species they have not seen before, in the group with that taxon id. Each takes an hour, so that dates differ.
const see = async ( groupId: number, photoDate: string | null = null ) => {
  jest.setSystemTime( Date.now() + HOUR );
  const date = parseObservationDate( photoDate, "a test" );
  const id = nextTaxonId;
  nextTaxonId += 1;
  await addToCollection(
    {
      taxon: {
        id: makeTaxonId( id ),
        name: `species ${id}`,
        iconic_taxon_id: ICONIC_TAXA.includes( groupId ) ? groupId : ANIMALS,
        ancestor_ids: [ANIMALS, groupId, id],
      },
    },
    {
      predictions: [],
      errorCode: 0,
      uri: "file:///photo.jpg",
      ...makeCoordinates( null, null ),
      date: date.status === "loaded" ? date.data : null,
    }
  );
  await settle();
};

// Only for a user who deletes nothing: deleting species lowers the progress.
describe( "challenge progress", () => {
  const OTHER_GROUP = 48222;
  const groupOf = ( type: string ) => ( type === "all" ? OTHER_GROUP : taxonDictForMissions[type] );
  const anyChallenge = fc.nat( missionsDict.length - 1 );

  const start = async ( index: number ) => {
    startOver();
    await setupChallenges( true );
    await startChallenge( index );
    await settle();
  };
  const completions = async () => (
    ( await notifications() ).filter( n => n.title === "notifications.challenge_completed" ).length
  );

  it( "can count every group a mission asks for", () => {
    const types = missionsDict.flatMap( missions => Object.values( missions ).flatMap( mission => mission.types ) );

    expect( types.filter( type => type !== "all" && !taxonDictForMissions[type] ) ).toEqual( [] );
  } );

  it( "never exceeds 100% and never goes back, whatever the user sees", async () => {
    const anySteps = anyChallenge.chain( index => {
      const groups = [OTHER_GROUP, ...Object.values( missionsDict[index] ).flatMap( mission => mission.types.map( groupOf ) )];
      return fc.record( {
        index: fc.constant( index ),
        steps: fc.array( fc.oneof(
          { weight: 12, arbitrary: fc.record( { group: fc.constantFrom( ...groups ), isBeforeTheChallenge: fc.constant( false ) } ) },
          { weight: 2, arbitrary: fc.record( { group: fc.constantFrom( ...groups ), isBeforeTheChallenge: fc.constant( true ) } ) },
          { weight: 1, arbitrary: fc.constant( "restart the app" as const ) },
          { weight: 1, arbitrary: fc.constant( "open the challenges" as const ) },
        ), { maxLength: 40, size: "max" } ),
      } );
    } );

    await fc.assert( fc.asyncProperty( anySteps, async ( { index, steps } ) => {
      await start( index );
      const missions = Object.values( missionsDict[index] );
      const seen: number[] = [];
      let before = ( await challenge( index ) )!;
      expect( before.numbersObserved ).toEqual( missions.map( () => 0 ) );

      for ( const step of steps ) {
        if ( step === "restart the app" ) {
          await setupChallenges( true );
        } else if ( step === "open the challenges" ) {
          await recalculateChallenges();
        } else {
          await see( step.group, step.isBeforeTheChallenge ? "2020:01:01 10:00:00" : null );
          if ( !step.isBeforeTheChallenge ) { seen.push( step.group ); }
        }
        const after = ( await challenge( index ) )!;

        expect( after.percentComplete ).toBeGreaterThanOrEqual( before.percentComplete );
        expect( after.percentComplete ).toBeLessThanOrEqual( 100 );
        expect( after.numbersObserved ).toEqual( missions.map( ( { number, types } ) => (
          Math.min( number, seen.filter( group => types.includes( "all" ) || types.some( type => groupOf( type ) === group ) ).length )
        ) ) );
        if ( before.completedDate ) { expect( after.completedDate ).toEqual( before.completedDate ); }
        before = after;
      }
      await settle();
      expect( await completions() ).toBe( before.percentComplete === 100 ? 1 : 0 );
    } ), SEARCH );
  } );

  it( "is 100% once the user has seen what every mission asks for, in any order", async () => {
    const anyWayToComplete = anyChallenge.chain( index => {
      const groups = Object.values( missionsDict[index] ).map( ( { number, types } ) => (
        fc.array( fc.constantFrom( ...types.map( groupOf ) ), { minLength: number, maxLength: number } )
      ) );
      return fc.tuple( ...groups )
        .chain( seen => fc.shuffledSubarray( seen.flat(), { minLength: seen.flat().length } ) )
        .map( seen => ( { index, seen } ) );
    } );

    await fc.assert( fc.asyncProperty( anyWayToComplete, async ( { index, seen } ) => {
      await start( index );

      for ( const groupId of seen ) { await see( groupId ); }

      const completed = await challenge( index );
      expect( completed?.percentComplete ).toBe( 100 );
      expect( completed?.completedDate ).not.toBeNull();
      expect( await completions() ).toBe( 1 );
    } ), SEARCH );
  } );
} );

// Only for a user who deletes nothing: deleting species takes badges back.
describe( "badges", () => {
  // what a badge for the number of species in any group has as its group
  const ANY_GROUP = 0;
  const earnedDates = () => new Map( realm.objects( BadgeRealm ).map( badge => [badge.name, badge.earned ? badge.earnedDate : null] ) );

  it( "are earned once, when the user has seen enough species, and stay earned", async () => {
    // few groups, so that the higher badges are reached too
    const anySteps = fc.uniqueArray( fc.constantFrom( ...ICONIC_TAXA, ANIMALS ), { minLength: 1, maxLength: 3 } ).chain( groups => (
      fc.array( fc.oneof(
        { weight: 12, arbitrary: fc.record( { group: fc.constantFrom( ...groups ) } ) },
        { weight: 1, arbitrary: fc.constant( "set up the badges again" as const ) },
        { weight: 1, arbitrary: fc.constant( "recount" as const ) },
      ), { maxLength: 60, size: "max" } )
    ) );

    await fc.assert( fc.asyncProperty( anySteps, async ( steps ) => {
      startOver();
      setupBadges();
      await settle();
      const seen: number[] = [];
      let before = earnedDates();

      for ( const step of steps ) {
        if ( step === "set up the badges again" ) {
          setupBadges();
          await settle();
        } else if ( step === "recount" ) {
          await recalculateBadges();
        } else {
          await see( step.group );
          seen.push( step.group );
        }
        const after = earnedDates();
        const badges = realm.objects( BadgeRealm ).filtered( "count > 0" );

        const reached = badges.filter( ( { iconicTaxonId, count } ) => (
          seen.filter( groupId => iconicTaxonId === ANY_GROUP || groupId === iconicTaxonId ).length >= count
        ) );
        expect( badges.filter( badge => badge.earned ).map( b => b.name ) ).toEqual( reached.map( b => b.name ) );
        before.forEach( ( date, name ) => {
          if ( date ) { expect( after.get( name ) ).toEqual( date ); }
        } );

        if ( typeof step === "object" ) {
          const isNew = ( { name }: BadgeRealm ) => !before.get( name );
          const { latestBadge, latestLevel } = await checkForNewBadges();
          expect( latestBadge?.name ).toBe( reached.find( b => b.iconicTaxonId !== ANY_GROUP && isNew( b ) )?.name );
          expect( latestLevel?.name ).toBe( reached.find( b => b.iconicTaxonId === ANY_GROUP && isNew( b ) )?.name );
        }
        before = after;
      }
    } ), SEARCH );
  } );
} );

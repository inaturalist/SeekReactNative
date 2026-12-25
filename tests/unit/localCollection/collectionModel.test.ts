import * as fc from "fast-check";
import Realm from "realm";

import realmConfig from "../../../localCollection/models";
import { addToCollection, deleteObservation, observations, replacePhoto, speciesCount } from "../../../localCollection/observations";
import {
  checkForNumSuccessfulUploads,
  markUploadsAsSeen,
  pendingUploads,
  saveObservationId,
  saveUpload,
  saveUploadFailed,
  saveUploadSucceeded,
} from "../../../localCollection/uploads";
import { parseObservationDate } from "../../../utility/observationDate";
import { makeCoordinates, makeTaxonId } from "../../factories";

// Runs random sequences of what a user does against the local collection and against a simple model of it.
// When they differ, fast-check prints { seed, path } and the shortest sequence that shows it.
// Pass { seed, path } to fc.assert as its second argument to replay it.

// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

jest.setTimeout( 60 * 1000 );

let realm: Realm;

beforeAll( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
} );

afterAll( () => realm.close() );

const turns = async ( count: number ) => {
  for ( let i = 0; i < count; i += 1 ) { await new Promise( ( resolve ) => { setImmediate( resolve ); } ); }
};

// Every call opens the collection first. Lets that take a different time each time, so that a call which resolves before
// its work is done is overtaken by the next one.
let turnsToOpen: number[] = [];
let opened = 0;
const openAfterSomeTurns = () => {
  const { open } = Realm;
  return jest.spyOn( Realm, "open" ).mockImplementation( ( async ( config: Realm.Configuration ) => {
    opened += 1;
    await turns( turnsToOpen[opened % turnsToOpen.length] );
    return open.call( Realm, config );
  } ) as typeof Realm.open );
};

interface Entry { species: number; day: number; photo: string | null; latitude: number }
interface Upload { uuid: string; species: number; status: "pending" | "succeeded" | "failed"; isSeen: boolean }

const imageOf = ( { day, photo, latitude }: Omit<Entry, "species"> ) => {
  const date = parseObservationDate( new Date( Date.UTC( 2024, 0, day ) ), "a test" );
  return {
    predictions: [],
    errorCode: 0,
    // an image can lack a uri, whatever its type says
    uri: photo as string,
    ...makeCoordinates( latitude, latitude + 1 ),
    date: date.status === "loaded" ? date.data : null,
  };
};

// few species, so that sequences come back to the same one
const anySpecies = fc.integer( { min: 1, max: 5 } );
const anyImage = {
  day: fc.integer( { min: 1, max: 300 } ),
  latitude: fc.integer( { min: -90, max: 90 } ),
  photo: fc.nat( 1000 ).map( n => `file:///${n}.jpg` ),
};

const anyChange = fc.oneof(
  { weight: 4, arbitrary: fc.record( { type: fc.constant( "add" as const ), species: anySpecies, ...anyImage, photo: fc.option( anyImage.photo ) } ) },
  { weight: 3, arbitrary: fc.record( { type: fc.constant( "delete" as const ), species: anySpecies } ) },
  { weight: 1, arbitrary: fc.record( { type: fc.constant( "replacePhoto" as const ), species: anySpecies, ...anyImage } ) },
  { weight: 2, arbitrary: fc.record( { type: fc.constant( "upload" as const ), species: anySpecies } ) },
);

type Change = typeof anyChange extends fc.Arbitrary<infer T> ? T : never;

const anyStep = fc.oneof(
  { weight: 8, arbitrary: anyChange },
  // the user is faster than the collection, on different species
  {
    weight: 2,
    arbitrary: fc.record( {
      type: fc.constant( "atOnce" as const ),
      changes: fc.uniqueArray( anyChange, { selector: change => change.species, minLength: 2, maxLength: 3 } ),
    } ),
  },
  {
    weight: 2,
    arbitrary: fc.record( {
      type: fc.constant( "finishUpload" as const ),
      nth: fc.nat( 5 ),
      status: fc.constantFrom( "succeeded" as const, "failed" as const ),
    } ),
  },
  { weight: 1, arbitrary: fc.record( { type: fc.constant( "seeUploads" as const ) } ) },
);

const upload = async ( uploads: Upload[], species: number ) => {
  const { uuid } = await saveUpload( {
    observed_on_string: "2024-05-01",
    taxon_id: species,
    geoprivacy: "open",
    captive_flag: false,
    place_guess: null,
    ...makeCoordinates( 1, 2 ),
    positional_accuracy: null,
    description: null,
    vision: true,
  }, "file:///upload.jpg" );
  uploads.push( { uuid: uuid!, species, status: "pending", isSeen: false } );
};

// Makes the change in the model, and returns the call that makes it in the collection
const applyToModel = ( model: Map<number, Entry>, uploads: Upload[], step: Change ): ( () => Promise<unknown> ) => {
  const { species } = step;
  if ( step.type === "upload" ) { return () => upload( uploads, species ); }
  const id = makeTaxonId( species );
  const seen = model.get( species );
  if ( step.type === "delete" ) {
    model.delete( species );
    return () => deleteObservation( id );
  }
  if ( step.type === "add" ) {
    // the app only adds species that are new to the collection
    if ( seen ) { return () => Promise.resolve(); }
    model.set( species, { species, day: step.day, photo: step.photo, latitude: step.latitude } );
    return () => addToCollection(
      { taxon: { id, name: `species ${species}`, iconic_taxon_id: 47126, ancestor_ids: [47126] } },
      imageOf( step )
    );
  }
  // the app only offers this for a species the user has seen
  if ( !seen ) { return () => Promise.resolve(); }
  model.set( species, { ...seen, photo: step.photo, latitude: step.latitude } );
  return () => replacePhoto( id, imageOf( step ) );
};

const finishUpload = async ( uploads: Upload[], nth: number, status: "succeeded" | "failed" ) => {
  const pending = uploads.filter( u => u.status === "pending" );
  if ( pending.length === 0 ) { return; }
  const finished = pending[nth % pending.length];
  // iNaturalist gives each observation its own id
  const { id } = await saveObservationId( finished.uuid, 1000 + uploads.indexOf( finished ) );
  await ( status === "succeeded" ? saveUploadSucceeded( id ) : saveUploadFailed( id ) );
  finished.status = status;
};

const expectSame = async ( model: Map<number, Entry>, uploads: Upload[] ) => {
  // all at once, so that no read gives a late write the time to finish before the next
  const [stored, count, pending, succeeded] = await Promise.all( [
    observations(),
    speciesCount(),
    pendingUploads(),
    checkForNumSuccessfulUploads(),
  ] );
  expect( stored.map( ( { taxon, date, latitude, longitude } ) => ( {
    species: taxon?.id,
    day: date && Math.round( ( date.getTime() - Date.UTC( 2024, 0, 0 ) ) / ( 24 * 60 * 60 * 1000 ) ),
    photo: taxon?.defaultPhoto?.mediumUrl ?? null,
    latitude,
    longitude,
  } ) ).sort( ( a, b ) => Number( a.species ) - Number( b.species ) ) )
    .toEqual( [...model.values()].map( entry => ( { ...entry, longitude: entry.latitude + 1 } ) ).sort( ( a, b ) => a.species - b.species ) );
  const days = stored.map( ( { date } ) => Number( date ) );
  expect( days ).toEqual( [...days].sort( ( a, b ) => b - a ) );
  expect( count ).toBe( model.size );

  expect( pending.map( u => `${u.uuid} ${u.taxon_id}` ).sort() )
    .toEqual( uploads.filter( u => u.status === "pending" ).map( u => `${u.uuid} ${u.species}` ).sort() );
  expect( succeeded ).toBe( uploads.filter( u => u.status === "succeeded" && !u.isSeen ).length );
};

describe( "the local collection", () => {
  it( "holds what the user added and did not delete, after every step, whatever is uploaded meanwhile", async () => {
    const open = openAfterSomeTurns();
    const anySteps = fc.array( anyStep, { maxLength: 15, size: "max" } );
    const anyTurns = fc.array( fc.nat( 3 ), { minLength: 1, maxLength: 20 } );

    await fc.assert( fc.asyncProperty( anySteps, anyTurns, async ( steps, turnsPerOpen ) => {
      realm.write( () => realm.deleteAll() );
      turnsToOpen = turnsPerOpen;
      opened = 0;
      // it keeps every call and result, which adds up to gigabytes in a long run
      open.mockClear();
      const model = new Map<number, Entry>();
      const uploads: Upload[] = [];

      try {
        for ( const step of steps ) {
          switch ( step.type ) {
            case "atOnce":
              await Promise.all( step.changes.map( c => applyToModel( model, uploads, c ) ).map( call => call() ) );
              break;
            case "finishUpload":
              await finishUpload( uploads, step.nth, step.status );
              break;
            case "seeUploads":
              await markUploadsAsSeen();
              uploads.forEach( u => { u.isSeen = u.isSeen || u.status === "succeeded"; } );
              break;
            case "add":
            case "delete":
            case "replacePhoto":
            case "upload":
              await applyToModel( model, uploads, step )();
          }
          // right away, as a screen that reloads its list does
          await expectSame( model, uploads );
        }
      } finally {
        // the collection updates badges and challenges in the background, so let that finish before the next sequence
        await turns( 20 );
      }
    } ), {
      numRuns: 100,
      // ends a long search for the shortest sequence, so that the seed is printed before jest gives up
      plugins: [fc.interruptAfterTimeLimit( 40 * 1000 )],
    } );
  } );
} );

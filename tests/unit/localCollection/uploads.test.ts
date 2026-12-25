import Realm from "realm";

import realmConfig from "../../../localCollection/models";
import {
  checkForNumSuccessfulUploads,
  markCurrentUploadAsSeen,
  markUploadsAsSeen,
  pendingUploads,
  saveObservationId,
  saveUpload,
  saveUploadFailed,
  saveUploadSucceeded,
} from "../../../localCollection/uploads";
import { makeCoordinates } from "../../factories";

// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

let realm: Realm;

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
} );

afterAll( () => realm.close() );

const observation = {
  observed_on_string: "2024-05-01",
  taxon_id: 47126,
  geoprivacy: "open",
  captive_flag: false,
  place_guess: null,
  ...makeCoordinates( 1, 2 ),
  positional_accuracy: null,
  description: null,
  vision: true,
};

describe( "saveUpload", () => {
  it( "queues the observation and its photo as a plain pending upload", async () => {
    const saved = await saveUpload( observation, "file:///photo.jpg" );

    expect( saved ).toMatchObject( { ...observation, photo: { id: null, uri: "file:///photo.jpg", uploadSucceeded: false } } );
    expect( saved ).not.toBeInstanceOf( Realm.Object );
    expect( ( await pendingUploads() ).map( ( u ) => u.uuid ) ).toEqual( [saved.uuid] );
  } );

  it( "reads an upload stored with invalid coordinates as one without a location", async () => {
    await saveUpload( observation, "file:///photo.jpg" );
    realm.write( () => realm.objects( "UploadObservationRealm" ).update( "latitude", 91 ) );

    expect( ( await pendingUploads() )[0] ).toMatchObject( { latitude: null, longitude: null } );
  } );

  it( "reads an upload stored with an invalid taxon id as one without a taxon", async () => {
    await saveUpload( { ...observation, taxon_id: 0 }, "file:///photo.jpg" );

    expect( ( await pendingUploads() )[0].taxon_id ).toBeNull();
  } );

  it( "only takes an observation with a date and a location", async () => {
    await expect( saveUpload( { ...observation, observed_on_string: null }, "file:///photo.jpg" ) ).rejects.toThrow( /Invariant violation/ );
    await expect( saveUpload( { ...observation, ...makeCoordinates( null, null ) }, "file:///photo.jpg" ) ).rejects.toThrow( /Invariant violation/ );

    expect( await pendingUploads() ).toEqual( [] );
  } );
} );

describe( "saveObservationId", () => {
  it( "stores the iNaturalist id on the upload's photo", async () => {
    const { uuid } = await saveUpload( observation, "file:///photo.jpg" );

    const photo = await saveObservationId( uuid, 7 );

    expect( photo.id ).toBe( 7 );
    expect( ( await pendingUploads() )[0].photo.id ).toBe( 7 );
  } );
} );

describe( "upload status", () => {
  it( "leaves other uploads alone when there is no iNaturalist id", async () => {
    await saveUpload( observation, "file:///photo.jpg" );

    await expect( saveUploadFailed( null ) ).rejects.toThrow( /Invariant violation/ );
    await expect( saveUploadSucceeded( null ) ).rejects.toThrow( /Invariant violation/ );

    expect( await pendingUploads() ).toHaveLength( 1 );
  } );

  it( "counts a finished upload until the user has seen it", async () => {
    const { uuid } = await saveUpload( observation, "file:///photo.jpg" );
    await saveObservationId( uuid, 7 );

    await saveUploadSucceeded( 7 );

    expect( await pendingUploads() ).toEqual( [] );
    expect( await checkForNumSuccessfulUploads() ).toBe( 1 );
    await markCurrentUploadAsSeen( { uuid } );
    expect( await checkForNumSuccessfulUploads() ).toBe( 0 );
  } );

  it( "marks every finished upload seen", async () => {
    for ( const id of [7, 8] ) {
      const { uuid } = await saveUpload( observation, "file:///photo.jpg" );
      await saveObservationId( uuid, id );
      await saveUploadSucceeded( id );
    }

    await markUploadsAsSeen();

    expect( await checkForNumSuccessfulUploads() ).toBe( 0 );
  } );

  it( "stops retrying an upload that failed for good", async () => {
    const { uuid } = await saveUpload( observation, "file:///photo.jpg" );
    await saveObservationId( uuid, 7 );

    await saveUploadFailed( 7 );

    expect( await pendingUploads() ).toEqual( [] );
    expect( await checkForNumSuccessfulUploads() ).toBe( 0 );
  } );
} );

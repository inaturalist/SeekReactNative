import { waitFor } from "@testing-library/react-native";
import Realm from "realm";

import realmConfig from "../../../localCollection/models";
import BadgeRealm from "../../../localCollection/models/BadgeRealm";
import NotificationRealm from "../../../localCollection/models/NotificationRealm";
import ObservationRealm from "../../../localCollection/models/ObservationRealm";
import PhotoRealm from "../../../localCollection/models/PhotoRealm";
import TaxonRealm from "../../../localCollection/models/TaxonRealm";
import {
  addToCollection,
  deleteObservation,
  observationOfTaxon,
  observations,
  observationsInYear,
  replacePhoto,
  saveCommonNames,
  speciesCount,
} from "../../../localCollection/observations";
import { observedNow } from "../../../utility/observationDate";
import { makeCoordinates, makeTaxonId } from "../../factories";

// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

let realm: Realm;

const addObservation = ( id: number, name: string, date: Date | null ) => realm.write( () => {
  const taxon = realm.create( TaxonRealm, {
    id,
    name,
    iconicTaxonId: 47126,
    ancestorIds: [],
    defaultPhoto: realm.create( PhotoRealm, { mediumUrl: "photo", backupUri: null } ),
  } );
  realm.create( ObservationRealm, { uuidString: `uuid-${id}`, date, taxon } );
} );

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
  addObservation( 1, "Quercus alba", new Date( "2024-01-01" ) );
  addObservation( 2, "Acer rubrum", new Date( "2024-06-01" ) );
} );

afterAll( () => realm.close() );

describe( "observations", () => {
  it( "returns plain observations, newest first", async () => {
    const result = await observations();

    expect( result.map( ( o ) => o.taxon?.name ) ).toEqual( ["Acer rubrum", "Quercus alba"] );
    expect( result[0] ).not.toBeInstanceOf( Realm.Object );
    expect( result[0].taxon ).not.toBeInstanceOf( Realm.Object );
  } );

  it( "returns no date for one stored without", async () => {
    addObservation( 3, "Pinus strobus", null );

    expect( ( await observationOfTaxon( makeTaxonId( 3 ) ) )?.date ).toBeNull();
    expect( await observations() ).toHaveLength( 3 );
  } );

  it( "returns the date of one from 1970-01-01", async () => {
    addObservation( 3, "Pinus strobus", new Date( 0 ) );

    expect( ( await observationOfTaxon( makeTaxonId( 3 ) ) )?.date ).toEqual( new Date( 0 ) );
  } );

  it( "returns no taxon for one stored with an invalid taxon id", async () => {
    addObservation( 0, "Pinus strobus", new Date( "2024-07-01" ) );

    expect( ( await observations() )[0].taxon ).toBeNull();
  } );

  it( "matches the scientific or common name, ignoring case, quotes included", async () => {
    await saveCommonNames( [[makeTaxonId( 1 ), "White Oak"], [makeTaxonId( 2 ), "Red maple's"]] );

    expect( ( await observations( "oak" ) ).map( ( o ) => o.taxon?.id ) ).toEqual( [1] );
    expect( ( await observations( "ACER" ) ).map( ( o ) => o.taxon?.id ) ).toEqual( [2] );
    expect( ( await observations( "maple's" ) ).map( ( o ) => o.taxon?.id ) ).toEqual( [2] );
  } );
} );

describe( "saveCommonNames", () => {
  it( "stores the names on the taxa and skips unknown taxa", async () => {
    await saveCommonNames( [[makeTaxonId( 1 ), "White oak"], [makeTaxonId( 99 ), "Nothing"]] );

    const result = await observations();
    expect( result.find( ( o ) => o.taxon?.id === 1 )?.taxon?.preferredCommonName ).toBe( "White oak" );
    expect( realm.objectForPrimaryKey( TaxonRealm, 99 ) ).toBeNull();
  } );
} );

describe( "deleteObservation", () => {
  it( "has removed the observation, its taxon and its photo when it resolves", async () => {
    await deleteObservation( makeTaxonId( 1 ) );

    expect( ( await observations() ).map( ( o ) => o.taxon?.id ) ).toEqual( [2] );
    expect( realm.objectForPrimaryKey( TaxonRealm, 1 ) ).toBeNull();
    expect( realm.objects( PhotoRealm ) ).toHaveLength( 1 );
  } );

  it( "takes back a badge the observation earned", async () => {
    realm.write( () => {
      realm.create( BadgeRealm, {
        name: "first",
        intlName: "first",
        index: 0,
        iconicTaxonId: 0,
        count: 2,
        earned: true,
        earnedDate: new Date(),
      } );
    } );

    await deleteObservation( makeTaxonId( 1 ) );

    expect( realm.objects( BadgeRealm )[0].earned ).toBe( false );
  } );

  it( "removes an observation without a photo", async () => {
    realm.write( () => realm.delete( realm.objects( PhotoRealm ) ) );

    await deleteObservation( makeTaxonId( 1 ) );

    expect( ( await observations() ).map( ( o ) => o.taxon?.id ) ).toEqual( [2] );
  } );

  it( "leaves the collection alone for an unknown taxon", async () => {
    await deleteObservation( makeTaxonId( 99 ) );

    expect( await observations() ).toHaveLength( 2 );
  } );
} );

describe( "observationsInYear", () => {
  it( "returns plain observations from Jan 1 up to the last second of the year", async () => {
    addObservation( 3, "Pinus strobus", new Date( 2023, 11, 31, 23, 59, 58 ) );
    addObservation( 4, "Betula nigra", new Date( 2025, 0, 1 ) );

    const result = await observationsInYear( 2024 );

    expect( result.map( ( o ) => o.taxon?.id ).sort() ).toEqual( [1, 2] );
    expect( result[0] ).not.toBeInstanceOf( Realm.Object );
    expect( ( await observationsInYear( 2023 ) ).map( ( o ) => o.taxon?.id ) ).toEqual( [3] );
  } );
} );

describe( "observationOfTaxon", () => {
  it( "returns the taxon's plain observation, or null when it is not in the collection", async () => {
    const seen = await observationOfTaxon( makeTaxonId( 1 ) );

    expect( seen?.taxon?.name ).toBe( "Quercus alba" );
    expect( seen ).not.toBeInstanceOf( Realm.Object );
    expect( await observationOfTaxon( makeTaxonId( 99 ) ) ).toBeNull();
  } );
} );

describe( "speciesCount", () => {
  it( "counts the taxa in the collection", async () => {
    expect( await speciesCount() ).toBe( 2 );
  } );
} );

describe( "addToCollection", () => {
  const observation = { taxon: { id: makeTaxonId( 3 ), name: "Pinus strobus", iconic_taxon_id: 47126, ancestor_ids: [47126] } };
  const image = { predictions: [], errorCode: 0, uri: "file:///new.jpg", ...makeCoordinates( 10, 20 ), date: observedNow() };

  it( "adds the observation with its taxon, photo, date and location", async () => {
    await addToCollection( observation, image );

    const added = await observationOfTaxon( makeTaxonId( 3 ) );
    expect( added?.date ).toEqual( image.date );
    expect( added?.latitude ).toBe( 10 );
    expect( added?.taxon?.ancestorIds ).toEqual( [47126] );
    expect( added?.taxon?.defaultPhoto?.mediumUrl ).toBe( "file:///new.jpg" );
  } );

  it( "takes the time it is added when the photo has no date", async () => {
    const before = new Date();
    await addToCollection( observation, { ...image, date: null } );

    const { date } = ( await observationOfTaxon( makeTaxonId( 3 ) ) )!;
    expect( date!.getTime() ).toBeGreaterThanOrEqual( before.getTime() );
  } );

  it( "notifies a power user at the 50th species", async () => {
    realm.write( () => {
      for ( let id = 100; id < 147; id += 1 ) {
        realm.create( TaxonRealm, { id, name: `taxon-${id}`, iconicTaxonId: 3, ancestorIds: [] } );
      }
    } );

    await addToCollection( observation, image );

    await waitFor( () => expect( realm.objects( NotificationRealm ).filtered( "title == $0", "notifications.earned_badges" ) ).toHaveLength( 1 ) );
  } );
} );

describe( "replacePhoto", () => {
  it( "swaps in the new photo and location for the taxon's observation", async () => {
    const date = observedNow();
    await replacePhoto( makeTaxonId( 1 ), { uri: "file:///new.jpg", ...makeCoordinates( 10, 20 ), date } );

    const replaced = await observationOfTaxon( makeTaxonId( 1 ) );
    expect( replaced?.taxon?.defaultPhoto?.mediumUrl ).toBe( "file:///new.jpg" );
    expect( replaced?.taxon?.defaultPhoto?.lastUpdated ).toEqual( date );
    expect( replaced?.latitude ).toBe( 10 );
    expect( replaced?.longitude ).toBe( 20 );
  } );
} );

import Realm from "realm";

import { deleteObservation, observations, observationsInYear, saveCommonNames } from "../../../localCollection/observations";
import realmConfig from "../../../models";
import BadgeRealm from "../../../models/BadgeRealm";
import ObservationRealm from "../../../models/ObservationRealm";
import PhotoRealm from "../../../models/PhotoRealm";
import TaxonRealm from "../../../models/TaxonRealm";

jest.unmock( "realm" );
// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

let realm: Realm;

const addObservation = ( id: number, name: string, date: Date ) => realm.write( () => {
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

  it( "matches the scientific or common name, ignoring case, quotes included", async () => {
    await saveCommonNames( [[1, "White Oak"], [2, "Red maple's"]] );

    expect( ( await observations( "oak" ) ).map( ( o ) => o.taxon?.id ) ).toEqual( [1] );
    expect( ( await observations( "ACER" ) ).map( ( o ) => o.taxon?.id ) ).toEqual( [2] );
    expect( ( await observations( "maple's" ) ).map( ( o ) => o.taxon?.id ) ).toEqual( [2] );
  } );
} );

describe( "saveCommonNames", () => {
  it( "stores the names on the taxa and skips unknown taxa", async () => {
    await saveCommonNames( [[1, "White oak"], [99, "Nothing"]] );

    const result = await observations();
    expect( result.find( ( o ) => o.taxon?.id === 1 )?.taxon?.preferredCommonName ).toBe( "White oak" );
    expect( realm.objectForPrimaryKey( TaxonRealm, 99 ) ).toBeNull();
  } );
} );

describe( "deleteObservation", () => {
  it( "has removed the observation, its taxon and its photo when it resolves", async () => {
    await deleteObservation( 1 );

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

    await deleteObservation( 1 );

    expect( realm.objects( BadgeRealm )[0].earned ).toBe( false );
  } );

  it( "leaves the collection alone for an unknown taxon", async () => {
    await deleteObservation( 99 );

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

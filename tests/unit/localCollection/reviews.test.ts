import Realm from "realm";

import realmConfig from "../../../localCollection/models";
import ReviewRealm from "../../../localCollection/models/ReviewRealm";
import { showStoreReview } from "../../../localCollection/reviews";

jest.unmock( "realm" );
// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

let realm: Realm;

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
} );

afterAll( () => realm.close() );

describe( "showStoreReview", () => {
  // react-native-store-review 0.4 has no isAvailable, so no review is ever requested or counted
  it( "leaves the stored reviews alone", async () => {
    const date = new Date( "2020-01-01" );
    realm.write( () => {
      realm.create( ReviewRealm, { date, timesSeen: 1 } );
    } );

    showStoreReview();
    await new Promise( setImmediate );

    expect( realm.objects( ReviewRealm ).map( ( { timesSeen } ) => timesSeen ) ).toEqual( [1] );
  } );
} );

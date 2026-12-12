import Realm from "realm";

import { userSettings } from "../../../localCollection/userSettings";
import realmConfig from "../../../models";
import UserSettingsRealm from "../../../models/UserSettingsRealm";

jest.unmock( "realm" );
// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

let realm: Realm;

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
} );

afterAll( () => realm.close() );

describe( "userSettings", () => {
  it( "is null before the settings are set up", async () => {
    expect( await userSettings() ).toBeNull();
  } );

  it( "returns the stored settings as a plain value", async () => {
    realm.write( () => {
      realm.create( UserSettingsRealm, { autoCapture: true, localSeasonality: false, scientificNames: true } );
    } );

    expect( await userSettings() ).toEqual( {
      autoCapture: true,
      localSeasonality: false,
      scientificNames: true,
      appVersion: "2.0.0",
    } );
  } );
} );

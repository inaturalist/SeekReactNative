import Realm from "realm";

import realmConfig from "../../../localCollection/models";
import UserSettingsRealm from "../../../localCollection/models/UserSettingsRealm";
import { setupUserSettings, updateUserSetting, userSettings } from "../../../localCollection/userSettings";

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

describe( "setupUserSettings", () => {
  it( "sets up the settings once and keeps them afterwards", async () => {
    await setupUserSettings();
    expect( await userSettings() ).toMatchObject( { autoCapture: false } );
    await updateUserSetting( "autoCapture", true );

    await setupUserSettings();

    expect( realm.objects( UserSettingsRealm ) ).toHaveLength( 1 );
    expect( await userSettings() ).toMatchObject( { autoCapture: true } );
  } );
} );

describe( "updateUserSetting", () => {
  it( "stores the value and returns it", async () => {
    await setupUserSettings();

    expect( await updateUserSetting( "scientificNames", true ) ).toBe( true );
    expect( await userSettings() ).toMatchObject( { scientificNames: true } );
  } );
} );

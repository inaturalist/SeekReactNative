import Realm from "realm";

import { deleteLogin, saveLogin, saveObservationCount } from "../../../localCollection/login";
import realmConfig from "../../../localCollection/models";
import LoginRealm from "../../../localCollection/models/LoginRealm";

jest.unmock( "realm" );
// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

let realm: Realm;

const profile = { login: "naturalist", icon_url: "https://example.org/icon.jpg", roles: ["admin"] };

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
} );

afterAll( () => realm.close() );

describe( "saveLogin", () => {
  it( "stores the token and profile", async () => {
    const saved = await saveLogin( profile, "token-1" );

    const expected = { loginToken: "token-1", username: "naturalist", profilePhoto: profile.icon_url, isAdmin: true };
    expect( saved ).toEqual( expected );
    expect( realm.objects( LoginRealm ) ).toHaveLength( 1 );
  } );

  it( "updates the one stored login", async () => {
    await saveLogin( profile, "token-1" );

    const saved = await saveLogin( { login: "other", icon_url: null }, "token-2" );

    expect( saved ).toEqual( { loginToken: "token-2", username: "other", profilePhoto: null, isAdmin: false } );
    expect( realm.objects( LoginRealm ) ).toHaveLength( 1 );
    expect( realm.objects( LoginRealm )[0].loginToken ).toBe( "token-2" );
  } );

  it( "offline, keeps and returns what is stored, or null when nothing is", async () => {
    expect( await saveLogin( null, "token-2" ) ).toBeNull();

    await saveLogin( profile, "token-1" );
    const saved = await saveLogin( null, "token-2" );

    expect( saved?.loginToken ).toBe( "token-1" );
    expect( saved ).not.toBeInstanceOf( Realm.Object );
  } );
} );

describe( "deleteLogin", () => {
  it( "removes the stored login", async () => {
    await saveLogin( profile, "token-1" );

    await deleteLogin();

    expect( realm.objects( LoginRealm ) ).toHaveLength( 0 );
  } );
} );

describe( "saveObservationCount", () => {
  it( "stores the count on the login and returns it", async () => {
    await saveLogin( profile, "token-1" );

    expect( await saveObservationCount( 12 ) ).toBe( 12 );
    expect( realm.objects( LoginRealm )[0].observationCount ).toBe( 12 );
  } );

  it( "throws with no login stored", async () => {
    await expect( saveObservationCount( 12 ) ).rejects.toThrow();
  } );
} );

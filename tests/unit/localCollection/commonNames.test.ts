import { waitFor } from "@testing-library/react-native";
import Realm from "realm";

import i18n from "../../../i18n";
import { getTaxonCommonName, setupCommonNames } from "../../../localCollection/commonNames";
import realmConfig from "../../../localCollection/models";
import UserSettingsRealm from "../../../localCollection/models/UserSettingsRealm";
import { makeTaxonId } from "../../factories";

// the module's common names file, as jest.config maps it
jest.mock( "../../mocks/commonNames", () => ( {
  __esModule: true,
  default: { names: [
    { i: 1, l: "en", n: "white oak" },
    { i: 1, l: "fr", n: "chêne blanc" },
  ] },
} ) );

// the module opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../../../localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );

let realm: Realm;

beforeEach( async () => {
  // holding the realm open keeps the in-memory data alive between module calls
  realm = await Realm.open( realmConfig );
  realm.write( () => realm.deleteAll() );
} );

afterAll( () => realm.close() );

describe( "setupCommonNames", () => {
  it( "loads the names in the display language, capitalized on lookup", async () => {
    realm.write( () => {
      realm.create( UserSettingsRealm, { autoCapture: false, localSeasonality: false, scientificNames: false, appVersion: "old" } );
    } );
    const previousLocale = i18n.locale;
    i18n.locale = "en";

    setupCommonNames( "en" );

    await waitFor( async () => expect( await getTaxonCommonName( makeTaxonId( 1 ) ) ).toBe( "White Oak" ) );
    expect( await getTaxonCommonName( makeTaxonId( 2 ) ) ).toBeNull();
    expect( realm.objects( UserSettingsRealm )[0].appVersion ).not.toBe( "old" );
    i18n.locale = previousLocale;
  } );
} );

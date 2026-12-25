import { getTaxonCommonName } from "../../localCollection/commonNames";
import { setupUserSettings } from "../../localCollection/userSettings";
import { makeTaxonId } from "../factories";
import { act, renderApp, screen } from "../helpers/renderApp";

// the app's common names file, as jest.config maps it
jest.mock( "../mocks/commonNames", () => ( {
  __esModule: true,
  default: { names: [{ i: 1, l: "en", n: "white oak" }] },
} ) );

describe( "LanguageProvider", () => {
  beforeEach( async () => {
    // loading the names needs the settings the splash screen creates
    await setupUserSettings();
    jest.useFakeTimers();
  } );
  afterEach( () => { jest.useRealTimers(); } );

  // reading the preferred language schedules the load, 5 seconds later
  const waitForLanguage = () => act( () => jest.advanceTimersByTimeAsync( 1000 ) );
  const waitForCommonNames = () => act( () => jest.advanceTimersByTimeAsync( 6000 ) );

  it( "loads the common names shortly after the app starts", async () => {
    renderApp( "Drawer", { screen: "About" } );

    await waitForLanguage();
    expect( await getTaxonCommonName( makeTaxonId( 1 ) ) ).toBeNull();
    await waitForCommonNames();

    expect( await getTaxonCommonName( makeTaxonId( 1 ) ) ).toBe( "White Oak" );
  } );

  it( "does not load them once the app is unmounted", async () => {
    renderApp( "Drawer", { screen: "About" } );
    await waitForLanguage();

    screen.unmount();
    await waitForCommonNames();

    expect( await getTaxonCommonName( makeTaxonId( 1 ) ) ).toBeNull();
  } );
} );

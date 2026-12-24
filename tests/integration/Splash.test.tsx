import { checkIfFirstLaunch } from "../../utility/deviceSettings";
import { renderApp, screen } from "../helpers/renderApp";

describe( "Splash", () => {
  it( "opens the home screen for a returning user", async () => {
    // asking marks the app as launched
    await checkIfFirstLaunch();

    renderApp();

    // the splash screen stays for 2 seconds
    expect( await screen.findByText( "SPECIES NEARBY", {}, { timeout: 4000 } ) ).toBeVisible();
  } );
} );

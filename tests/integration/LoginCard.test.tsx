import { makeBadge } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { fireEvent, renderApp, screen, waitFor } from "../helpers/renderApp";
import { signIn } from "../helpers/signIn";

describe( "LoginCard", () => {
  // the Achievements screen shows the card once it has loaded the user's level
  beforeEach( () => seedLocalCollection( { badges: [makeBadge( { key: "tadpole" } )] } ) );

  it( "takes a signed-out user to the login options", async () => {
    renderApp( "Drawer", { screen: "Achievements" } );

    fireEvent.press( await screen.findByText( "LOG IN WITH INATURALIST" ) );

    // the login screen fades in
    await waitFor( () => expect( screen.getByText( "CONTINUE WITHOUT SIGNING IN" ) ).toBeVisible() );
  } );

  it( "signs a signed-in user out", async () => {
    await signIn();
    renderApp( "Drawer", { screen: "Achievements" } );

    const signOut = await screen.findByText( "SIGN OUT OF INATURALIST" );
    expect( screen.getByText( /^Upload and keep track of your observations using the iNaturalist app/ ) ).toBeVisible();
    fireEvent.press( signOut );

    expect( await screen.findByText( "LOG IN WITH INATURALIST" ) ).toBeVisible();
  } );
} );

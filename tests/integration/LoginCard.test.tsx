import * as usersApi from "../../api/users";
import { saveAccessToken } from "../../utility/deviceSettings";
import { makeBadge } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { fireEvent, renderApp, screen, waitFor } from "../helpers/renderApp";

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
    await saveAccessToken( "token" );
    jest.spyOn( usersApi, "fetchUserMe" ).mockResolvedValue( {
      page: 1,
      per_page: 1,
      results: [{ icon_url: null, id: 1, login: "seeker", roles: [] }],
      total_results: 1,
    } );
    renderApp( "Drawer", { screen: "Achievements" } );

    fireEvent.press( await screen.findByText( "SIGN OUT OF INATURALIST" ) );

    expect( await screen.findByText( "LOG IN WITH INATURALIST" ) ).toBeVisible();
  } );
} );

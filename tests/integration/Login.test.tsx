import * as authApi from "../../api/auth";
import * as jwtApi from "../../api/jwt";
import * as usersApi from "../../api/users";
import { oauthToken, oauthTokenWrongPassword, userMe } from "../fixtures/api/byHand";
import { failNextStorageWrite } from "../helpers/deviceStorage";
import { fireEvent, renderApp, screen, waitFor } from "../helpers/renderApp";

const fillInLogin = async () => {
  renderApp( "Login" );
  fireEvent.changeText( await screen.findByPlaceholderText( "Username or email" ), "someone" );
  fireEvent.changeText( screen.getByPlaceholderText( "*********" ), "password" );
};
const pressLogIn = () => fireEvent.press( screen.getByText( "LOG IN" ) );
const loginError = () => screen.getByTestId( "loginError" );

describe( "Logging in to iNaturalist", () => {
  it( "logs the user in", async () => {
    const askForUser = jest.spyOn( jwtApi, "fetchJSONWebToken" );
    jest.spyOn( usersApi, "fetchUserMe" ).mockResolvedValue( userMe.body );
    jest.spyOn( authApi, "fetchOAuthToken" ).mockResolvedValue( oauthToken.body );

    await fillInLogin();
    pressLogIn();

    // visible once the screen transition is over
    await waitFor( () => expect( screen.getByText( /^You’ve linked an iNaturalist account/ ) ).toBeVisible() );
    await waitFor( () => expect( askForUser ).toHaveBeenCalledWith( oauthToken.body.access_token ) );
  } );

  it( "says why the server refused the login", async () => {
    jest.spyOn( authApi, "fetchOAuthToken" ).mockResolvedValue( oauthTokenWrongPassword.body );

    await fillInLogin();
    pressLogIn();

    await waitFor( () => expect( loginError() ).toHaveTextContent( "Invalid email, username, or password." ) );

    fireEvent.changeText( screen.getByPlaceholderText( "*********" ), "" );
    pressLogIn();

    expect( loginError() ).toHaveTextContent( "Missing password" );
  } );

  it( "says that the login failed when the server gives no reason", async () => {
    jest.spyOn( authApi, "fetchOAuthToken" ).mockResolvedValue( { error: "invalid_client" } );

    await fillInLogin();
    pressLogIn();

    await waitFor( () => expect( loginError() ).toHaveTextContent( "Authentication failed" ) );
  } );

  it( "stays on the screen with an error when the login can't be stored", async () => {
    jest.spyOn( authApi, "fetchOAuthToken" ).mockResolvedValue( oauthToken.body );

    await fillInLogin();
    failNextStorageWrite();
    pressLogIn();

    await waitFor( () => expect( loginError() ).toBeVisible() );
    expect( screen.queryByText( /^You’ve linked an iNaturalist account/ ) ).not.toBeOnTheScreen();
  } );
} );

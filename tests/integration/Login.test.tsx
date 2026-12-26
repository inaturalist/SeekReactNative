import * as authApi from "../../api/auth";
import * as jwtApi from "../../api/jwt";
import * as usersApi from "../../api/users";
import i18n from "../../i18n";
import { fetchAccessToken, saveAccessToken } from "../../utility/deviceSettings";
import { oauthToken, oauthTokenWrongPassword, userMe } from "../fixtures/api/byHand";
import { failNextStorageWrite } from "../helpers/deviceStorage";
import { act, fireEvent, renderApp, screen, waitFor } from "../helpers/renderApp";

const typeLogin = async () => {
  fireEvent.changeText( await screen.findByPlaceholderText( "Username or email" ), "someone" );
  fireEvent.changeText( screen.getByPlaceholderText( "*********" ), "password" );
};
const fillInLogin = () => {
  renderApp( "Login" );
  return typeLogin();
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

  it( "keeps the user signed out when an earlier answer about their profile arrives late", async () => {
    await saveAccessToken( "token" );
    let answerLate = () => {};
    jest.spyOn( usersApi, "fetchUserMe" )
      .mockReturnValueOnce( new Promise( ( resolve ) => { answerLate = () => resolve( userMe.body ); } ) )
      .mockResolvedValue( userMe.body );
    jest.spyOn( authApi, "fetchOAuthToken" ).mockResolvedValue( oauthToken.body );
    const pressLast = async ( text: string ) => fireEvent.press( ( await screen.findAllByText( text ) ).at( -1 )! );

    // without the profile the app looks signed out, so the user logs in again
    renderApp( "Drawer", { screen: "iNatStats" } );
    await pressLast( "LOG IN WITH INATURALIST" );
    await waitFor( () => expect( screen.getByText( "CONTINUE WITHOUT SIGNING IN" ) ).toBeVisible() );
    await pressLast( "LOG IN WITH INATURALIST" );
    await typeLogin();
    pressLogIn();
    await pressLast( i18n.t( "inat_signup.continue" ).toLocaleUpperCase() );
    fireEvent.press( await screen.findByText( "SIGN OUT OF INATURALIST" ) );
    await waitFor( () => expect( screen.queryByText( "SIGN OUT OF INATURALIST" ) ).not.toBeOnTheScreen() );
    expect( await fetchAccessToken() ).toBeNull();

    await act( async () => {
      answerLate();
      await new Promise( ( resolve ) => { setTimeout( resolve, 50 ); } );
    } );

    expect( screen.queryByText( "SIGN OUT OF INATURALIST" ) ).not.toBeOnTheScreen();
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

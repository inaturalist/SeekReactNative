import type { TokenError } from "../../api/jwt";
import * as jwtApi from "../../api/jwt";
import i18n from "../../i18n";
import { fetchAccessToken } from "../../utility/deviceSettings";
import { act, fireEvent, renderApp, screen, waitFor } from "../helpers/renderApp";
import { signIn } from "../helpers/signIn";

const openPage = ( error: TokenError ) => {
  jest.spyOn( jwtApi, "fetchJSONWebToken" ).mockResolvedValue( { status: "failed", error } );
  renderApp( "FullAnnouncement", { uri: "https://example.org", loggedIn: true } );
};

describe( "A web page for signed-in users while iNaturalist is down", () => {
  it( "says how many hours it takes when the server says so", async () => {
    openPage( { type: "downtime", numOfHours: 3 } );

    await waitFor( () => expect(
      screen.getByText( "Service temporarily unavailable. Please try again in 3 hours." )
    ).toBeVisible() );
  } );

  it( "says a few hours otherwise", async () => {
    openPage( { type: "downtime" } );

    await waitFor( () => expect(
      screen.getByText( "iNaturalist’s server is undergoing maintenance. Please try again in a few hours." )
    ).toBeVisible() );
  } );
} );

describe( "Closing the page where users can delete their account", () => {
  const realFetch = global.fetch;
  afterEach( () => { global.fetch = realFetch; } );

  // The user closes the page, and iNaturalist answers the check of their login like this
  const closePage = async ( answer: () => Promise<Response> ) => {
    await signIn();
    renderApp( "Drawer", { screen: "Settings" } );
    const deleteButton = await screen.findByText( i18n.t( "settings.delete" ).toLocaleUpperCase() );
    // the button only works once the user is signed in
    await act( async () => { await new Promise( ( resolve ) => { setTimeout( resolve, 50 ); } ); } );
    fireEvent.press( deleteButton );
    const close = await screen.findByLabelText( i18n.t( "accessibility.close" ) );

    const askServer = jest.fn( answer );
    global.fetch = askServer;
    jest.spyOn( jwtApi, "fetchJSONWebToken" )
      .mockImplementation( jest.requireActual<typeof jwtApi>( "../../api/jwt" ).fetchJSONWebToken );
    fireEvent.press( close );
    await waitFor( () => expect( askServer ).toHaveBeenCalled() );
    // let the app act on the answer
    await act( async () => { await new Promise( ( resolve ) => { setTimeout( resolve, 50 ); } ); } );
  };

  it( "signs the user out when iNaturalist no longer accepts their login", async () => {
    await closePage( () => Promise.resolve( new Response( "", { status: 401 } ) ) );

    expect( await fetchAccessToken() ).toBeNull();
  } );

  it.each( [
    ["there is no internet", () => Promise.reject( new TypeError( "Network request failed" ) )],
    ["iNaturalist is down", () => Promise.resolve( new Response( "<html>Down for maintenance</html>", { status: 503 } ) )],
  ] )( "keeps the user signed in when %s", async ( _name, answer ) => {
    await closePage( answer );

    expect( await fetchAccessToken() ).toBe( "token" );
  } );
} );

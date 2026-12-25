import type { TokenError } from "../../api/jwt";
import * as jwtApi from "../../api/jwt";
import { renderApp, screen, waitFor } from "../helpers/renderApp";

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

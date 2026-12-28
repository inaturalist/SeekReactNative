import * as announcementsApi from "../../api/announcements";
import type { ApiAnnouncement } from "../../api/types";
import { fireEvent, renderApp, screen, waitFor } from "../helpers/renderApp";
import { signIn } from "../helpers/signIn";

const announcement: ApiAnnouncement = {
  id: 1,
  body: "<p>This is a mobile announcement</p>",
  dismissible: false,
  start: "1971-01-01T00:00:00.000Z",
  placement: "mobile/home",
};

const newerDismissibleAnnouncement: ApiAnnouncement = {
  id: 2,
  body: "<p>This is a dismissible announcement</p>",
  dismissible: true,
  start: "1971-01-02T00:00:00.000Z",
  placement: "mobile/home",
};

const serverHas = ( announcements: ApiAnnouncement[] ) => jest.spyOn( announcementsApi, "searchAnnouncements" )
  .mockResolvedValue( announcements );

const shownAnnouncement = () => screen.findByTestId( "announcements-webview" );

describe( "Announcements on the home screen", () => {
  beforeEach( signIn );

  it( "shows the announcement in the app's language, without a dismiss button when it has to stay", async () => {
    const searchAnnouncements = serverHas( [announcement] );
    renderApp( "Drawer", { screen: "Home" } );

    expect( await shownAnnouncement() ).toHaveProp( "source", { html: announcement.body } );
    expect( screen.getByText( "INATURALIST ANNOUNCEMENTS" ) ).toBeVisible();
    expect( screen.queryByText( "DISMISS" ) ).not.toBeOnTheScreen();
    expect( searchAnnouncements ).toHaveBeenCalledWith( expect.objectContaining( { locale: "en" } ), expect.anything() );
  } );

  it( "goes away when the user signs out", async () => {
    serverHas( [announcement] );
    renderApp( "Drawer", { screen: "Home" } );
    expect( await shownAnnouncement() ).toBeVisible();

    fireEvent.press( screen.getByTestId( "side-menu-inat" ) );
    fireEvent.press( await screen.findByText( "SIGN OUT OF INATURALIST" ) );
    await waitFor( () => expect( screen.queryByText( "SIGN OUT OF INATURALIST" ) ).not.toBeOnTheScreen() );
    fireEvent.press( screen.getByTestId( "side-menu-home" ) );

    await waitFor( () => expect( screen.getByText( "SPECIES NEARBY" ) ).toBeVisible() );
    expect( screen.queryByText( "INATURALIST ANNOUNCEMENTS" ) ).not.toBeOnTheScreen();
  } );

  it( "shows no card without an announcement for the home screen", async () => {
    const searchAnnouncements = serverHas( [{ ...announcement, placement: "mobile" }] );
    renderApp( "Drawer", { screen: "Home" } );

    await waitFor( () => expect( searchAnnouncements ).toHaveBeenCalled() );
    // the rest of the signed-in home screen has loaded
    expect( await screen.findByText( "SPECIES NEARBY" ) ).toBeVisible();
    expect( screen.queryByText( "INATURALIST ANNOUNCEMENTS" ) ).not.toBeOnTheScreen();
  } );

  it( "shows the oldest announcement first and the next one once it is dismissed", async () => {
    const oldest = { ...announcement, dismissible: true };
    serverHas( [newerDismissibleAnnouncement, oldest] );
    const dismissAnnouncement = jest.spyOn( announcementsApi, "dismissAnnouncement" ).mockImplementation( () => {
      serverHas( [newerDismissibleAnnouncement] );
      return Promise.resolve( {} );
    } );
    renderApp( "Drawer", { screen: "Home" } );
    expect( await shownAnnouncement() ).toHaveProp( "source", { html: oldest.body } );

    fireEvent.press( screen.getByText( "DISMISS" ) );

    await waitFor( () => expect( screen.getByTestId( "announcements-webview" ) )
      .toHaveProp( "source", { html: newerDismissibleAnnouncement.body } ) );
    expect( dismissAnnouncement ).toHaveBeenCalledWith( { id: oldest.id }, expect.anything() );
  } );

  it( "takes a dismissed announcement off the screen when the server can't be reached", async () => {
    const oldest = { ...announcement, dismissible: true };
    serverHas( [newerDismissibleAnnouncement, oldest] );
    jest.spyOn( announcementsApi, "dismissAnnouncement" ).mockRejectedValue( new Error( "Network request failed" ) );
    renderApp( "Drawer", { screen: "Home" } );
    expect( await shownAnnouncement() ).toHaveProp( "source", { html: oldest.body } );

    fireEvent.press( screen.getByText( "DISMISS" ) );

    await waitFor( () => expect( screen.getByTestId( "announcements-webview" ) )
      .toHaveProp( "source", { html: newerDismissibleAnnouncement.body } ) );
  } );
} );

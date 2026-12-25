import icons from "../../assets/icons";
import { makeBadge } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { fireEvent, imageSources, renderApp, screen, waitFor, within } from "../helpers/renderApp";

const menu = () => within( screen.getByTestId( "side-menu" ) );

describe( "Side menu", () => {
  it.each( [
    // name in the menu, its icon, and a text only that screen has
    ["HOME", icons.menuHome, "SPECIES NEARBY"],
    ["ACHIEVEMENTS", icons.menuAchievements, "TADPOLE"],
    ["CHALLENGES", icons.menuChallenges, "IN PROGRESS"],
    ["MY OBSERVATIONS", icons.menuObservations, "YOU DON’T HAVE ANY OBSERVATIONS YET!"],
    ["INATURALIST", icons.menuInat, "INATURALIST VS SEEK"],
    ["ABOUT", icons.menuAbout, "Seek is designed & developed by the iNaturalist team:"],
    ["SETTINGS", icons.menuSettings, "IN-APP LANGUAGE"],
  ] )( "goes to %s", async ( name, icon, textOnScreen ) => {
    await seedLocalCollection( { badges: [makeBadge( { key: "tadpole" } )] } );
    renderApp( "Drawer", { screen: name === "ABOUT" ? "Settings" : "About" } );
    fireEvent.press( await screen.findByLabelText( "Open menu" ) );
    const item = menu().getByLabelText( name );
    expect( within( item ).getByText( name ) ).toBeVisible();
    expect( imageSources( item ) ).toEqual( [icon] );

    fireEvent.press( item );

    await waitFor( () => expect( screen.getByText( textOnScreen ) ).toBeVisible() );
  } );
} );

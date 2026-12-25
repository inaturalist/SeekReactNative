import { Alert } from "react-native";

import i18n from "../../i18n";
import { getLanguage, toggleLanguage } from "../../utility/deviceSettings";
import { act, fireEvent, renderApp, screen } from "../helpers/renderApp";

const openSettings = async () => {
  // the picker takes the language as it is when the screen opens, so give the app time to load it
  renderApp( "Drawer", { screen: "About" } );
  await act( () => getLanguage() );
  fireEvent.press( screen.getByTestId( "side-menu-settings" ) );
  return screen.findByTestId( "picker" );
};

// the React Compiler caches the texts of screens that are already open, so look at one that was not
const openAnotherScreen = () => fireEvent.press( screen.getByTestId( "side-menu-inat" ) );

describe( "In-app language", () => {
  const previousLocale = i18n.locale;
  afterEach( () => { i18n.locale = previousLocale; } );

  it( "changes once the user is done picking and confirms", async () => {
    const alert = jest.spyOn( Alert, "alert" ).mockImplementation( () => {} );
    const picker = await openSettings();
    expect( screen.getByText( "IN-APP LANGUAGE" ) ).toBeVisible();
    expect( screen.getByDisplayValue( "ENGLISH" ) ).toBeVisible();

    fireEvent( picker, "onValueChange", "es" );
    expect( alert ).not.toHaveBeenCalled();
    fireEvent( picker, "onDonePress" );
    expect( alert ).toHaveBeenCalledWith( "", "Switch the in-app language to Español?", expect.anything() );

    const confirm = alert.mock.calls[0][2]?.find( ( { text } ) => text === "Confirm" );
    await act( async () => confirm?.onPress?.() );

    expect( screen.getByDisplayValue( "ESPAÑOL" ) ).toBeVisible();
    openAnotherScreen();
    expect( await screen.findByText( "TU OBSERVACIÓN PUEDE MARCAR LA DIFERENCIA" ) ).toBeVisible();
    // the next launch starts in it
    expect( await getLanguage() ).toBe( "es" );
  } );

  it( "goes back to the device's language without asking", async () => {
    const alert = jest.spyOn( Alert, "alert" ).mockImplementation( () => {} );
    toggleLanguage( "es" );
    i18n.locale = "es";
    await openSettings();

    fireEvent.press( screen.getByText( "Usar las opciones de idioma del móvil" ) );

    openAnotherScreen();
    // the device is in English
    expect( await screen.findByText( "YOUR OBSERVATION COULD MAKE A DIFFERENCE" ) ).toBeVisible();
    expect( alert ).not.toHaveBeenCalled();
    expect( await getLanguage() ).toBe( "device" );
  } );
} );

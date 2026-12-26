import i18n from "../../i18n";
import { toggleLanguage } from "../../utility/deviceSettings";
import { fireEvent, renderApp, screen, waitFor } from "../helpers/renderApp";

const englishRanks = ["KINGDOM", "PHYLUM", "CLASS", "ORDER", "FAMILY", "GENUS", "SPECIES"];
const russianRanks = ["ЦАРСТВО", "ТИП", "КЛАСС", "ОТРЯД", "СЕМЕЙСТВО", "РОД", "ВИД"];
// Accented Greek capitals, which is what toLocaleUpperCase returns for these names.
const greekRanks = ["ΒΑΣΊΛΕΙΟ", "ΣΥΝΟΜΟΤΑΞΊΑ", "ΟΜΟΤΑΞΊΑ", "ΤΆΞΗ", "ΟΙΚΟΓΈΝΕΙΑ", "ΓΈΝΟΣ", "ΕΊΔΟΣ"];

describe( "Camera help", () => {
  const previousLocale = i18n.locale;
  afterEach( () => { i18n.locale = previousLocale; } );

  it.each( [
    { language: "en", ranks: englishRanks },
    { language: "ru", ranks: russianRanks },
    // the longest names
    { language: "el", ranks: greekRanks },
  ] )( "opens from the camera and names the seven taxonomic ranks in the user's language ($language)", async ( { language, ranks } ) => {
    await toggleLanguage( language );
    // the splash screen, which this skips, gives the app time to load the language
    i18n.locale = language;
    renderApp( "Camera" );

    fireEvent.press( await screen.findByLabelText( i18n.t( "accessibility.open_help" ) ) );

    // the screen fades in
    await waitFor( () => expect( screen.getByText( ranks[0] ) ).toBeVisible() );
    ranks.forEach( ( rank ) => { expect( screen.getByText( rank ) ).toBeVisible(); } );
  } );
} );

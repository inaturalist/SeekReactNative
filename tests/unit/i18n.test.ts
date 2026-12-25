import i18n from "../../i18n";
import en from "../../translations/en.json";
import ru from "../../translations/ru.json";

describe( "pluralization", ( ) => {
  it( "should translate few and other forms separately in Croatian", ( ) => {
    const fewForm = i18n.t( "results.error_downtime_plural", { count: 3, locale: "hr" } )
      .replace( "3", "" );
    const otherForm = i18n.t( "results.error_downtime_plural", { count: 30, locale: "hr" } )
      .replace( "30", "" );
    expect( fewForm ).not.toEqual( otherForm );
  } );

  it( "should use the one form for a count of 1 only in English", ( ) => {
    expect( i18n.t( "results.error_downtime_plural", { count: 1, locale: "en" } ) )
      .toEqual( "Service temporarily unavailable. Please try again in 1 hour." );
    expect( i18n.t( "results.error_downtime_plural", { count: 2, locale: "en" } ) )
      .toEqual( "Service temporarily unavailable. Please try again in 2 hours." );
  } );

  it( "should use the other form for a count of 0 in English", ( ) => {
    expect( i18n.t( "seek_year_in_review.x_new_species", { count: 0, locale: "en" } ) )
      .toEqual( "0 new species" );
  } );
} );

describe( "downtime message with no known hour count", ( ) => {
  it.each( [
    { locale: "en", translated: en.post_to_inat_card.error_downtime_a_few_hours },
    { locale: "ru", translated: ru.post_to_inat_card.error_downtime_a_few_hours },
  ] )( "is translated in $locale", ( { locale, translated } ) => {
    const text = i18n.t( "post_to_inat_card.error_downtime_a_few_hours", { locale } );
    expect( text ).not.toMatch( /missing|\{\{/ );
    expect( text ).toEqual( translated );
  } );
} );

describe( "plural form", ( ) => {
  const counts = [...Array( 1001 ).keys( ), 1_000_000, 1_000_001, 2_000_000];
  const forms = ["zero", "one", "two", "few", "many", "other"];
  const languages = Object.keys( i18n.translations );
  // a device reports a region too, such as ru-RU; any region gives the language's rule
  const deviceTags = languages.filter( l => !l.includes( "-" ) ).map( l => `${l}-${l.toUpperCase( )}` );

  beforeAll( ( ) => {
    const everyForm = { everyForm: Object.fromEntries( forms.map( form => [form, form] ) ) };
    i18n.store( Object.fromEntries( languages.map( language => [language, everyForm] ) ) );
  } );

  afterEach( ( ) => {
    i18n.locale = "en";
  } );

  it.each( [...languages, ...deviceTags] )( "is the platform's for every count in %s", ( locale ) => {
    i18n.locale = locale;
    // our pt is the Portuguese of Portugal, and Intl's that of Brazil
    const platform = new Intl.PluralRules( locale === "pt" ? "pt-PT" : locale );

    const chosen = counts.map( count => `${count} ${i18n.t( "everyForm", { count } )}` );

    expect( chosen ).toEqual( counts.map( count => `${count} ${platform.select( count )}` ) );
  } );

  it( "is the English one when the device's language has no translation", ( ) => {
    i18n.locale = "ko-KR";

    expect( i18n.t( "everyForm", { count: 1 } ) ).toBe( "one" );
  } );
} );

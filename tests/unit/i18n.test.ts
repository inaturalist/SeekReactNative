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

  it( "should use the one form for a count of 1 with the default rule", ( ) => {
    expect( i18n.t( "results.error_downtime_plural", { count: 1, locale: "en" } ) )
      .toEqual( "Service temporarily unavailable. Please try again in 1 hour." );
    expect( i18n.t( "results.error_downtime_plural", { count: 2, locale: "en" } ) )
      .toEqual( "Service temporarily unavailable. Please try again in 2 hours." );
  } );

  it( "should fall back to the other form for a count of 0 without a zero form", ( ) => {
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

describe( "Croatian plural rule", ( ) => {
  const rule = i18n.pluralization.get( "hr" );
  it.each( [
    [1, "one"], [21, "one"], [11, "other"],
    [2, "few"], [22, "few"], [24, "few"],
    [12, "other"], [13, "other"], [14, "other"], [112, "other"], [5, "other"],
  ] )( "%i resolves to %s", ( count, form ) => {
    expect( rule( i18n, count ) ).toEqual( [form] );
  } );
} );

import i18n from "../../i18n";

describe( "pluralization", ( ) => {
  it( "should translate few and other forms separately in Croatian", ( ) => {
    const fewForm = i18n.t( "results.error_downtime_plural", { count: 3, locale: "hr" } )
      .replace( "3", "" );
    const otherForm = i18n.t( "results.error_downtime_plural", { count: 30, locale: "hr" } )
      .replace( "30", "" );
    expect( fewForm ).not.toEqual( otherForm );
  } );

  it( "should use the other form for 12 in Croatian", ( ) => {
    const twelveForm = i18n.t( "results.error_downtime_plural", { count: 12, locale: "hr" } )
      .replace( "12", "" );
    const otherForm = i18n.t( "results.error_downtime_plural", { count: 30, locale: "hr" } )
      .replace( "30", "" );
    expect( twelveForm ).toEqual( otherForm );
  } );

  it( "should translate one and other forms separately in English", ( ) => {
    const oneForm = i18n.t( "results.error_downtime_plural", { count: 1, locale: "en" } )
      .replace( "1", "" );
    const otherForm = i18n.t( "results.error_downtime_plural", { count: 2, locale: "en" } )
      .replace( "2", "" );
    expect( oneForm ).not.toEqual( otherForm );
  } );
} );

import i18n from "../../i18n";

describe( "pluralization", ( ) => {
  it( "should translate few and other forms separately in Croatian", ( ) => {
    const fewForm = i18n.t( "results.error_downtime_plural", { count: 3, locale: "hr" } )
      .replace( "3", "" );
    const otherForm = i18n.t( "results.error_downtime_plural", { count: 30, locale: "hr" } )
      .replace( "30", "" );
    expect( fewForm ).not.toEqual( otherForm );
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

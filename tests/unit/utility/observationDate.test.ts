import { log } from "../../../react-native-logs.config";
import { parseObservationDate } from "../../../utility/observationDate";

const loaded = ( data: Date | null ) => ( { status: "loaded", data } );
const failed = { status: "failed", error: { type: "observationDate" } };

describe( "parseObservationDate", () => {
  it.each( [
    [new Date( "2024-06-01T12:00:00Z" )],
    [new Date( 0 )],
    [new Date( 1970, 0, 1 )],
  ] )( "keeps %p from the local collection", ( date ) => {
    expect( parseObservationDate( date, "a test" ) ).toEqual( loaded( date ) );
  } );

  it.each( [
    ["2018:03:30 21:14:00", new Date( 2018, 2, 30, 21, 14, 0 )],
    ["2024:02:29 00:00:00", new Date( 2024, 1, 29 )],
    ["1900:01:01 00:00:00", new Date( 1900, 0, 1 )],
    ["1970:01:01 00:00:00", new Date( 1970, 0, 1 )],
    ["1970:01:01 00:00:01", new Date( 1970, 0, 1, 0, 0, 1 )],
    ["1969:12:31 23:59:59", new Date( 1969, 11, 31, 23, 59, 59 )],
  ] )( "reads %s from a photo as local time", ( text, date ) => {
    expect( parseObservationDate( text, "a test" ) ).toEqual( loaded( date ) );
  } );

  it.each( [[null], [undefined], [""]] )( "takes %p for no date", ( value ) => {
    expect( parseObservationDate( value, "a test" ) ).toEqual( loaded( null ) );
  } );

  it.each( [
    // zero, also as older versions stored it
    [new Date( 1899, 10, 30 )],
    ["0000:00:00 00:00:00"],
    [0],
    // no such time
    [new Date( NaN )],
    ["2023:02:29 12:00:00"],
    ["2018:13:01 12:00:00"],
    ["2018:03:30 24:00:00"],
    ["2018:03:30 10:61:00"],
    ["0018:03:30 10:00:00"],
    ["1899:12:31 23:59:59"],
    // not how EXIF writes it
    ["2018-03-30T21:14:00"],
    ["2018:03:30"],
    ["    :  :     :  :  "],
    ["yesterday"],
    [1717243200],
    [{}],
  ] )( "rejects %p, and writes it to the app log", ( value ) => {
    const error = jest.spyOn( log.extend( "observationDate" ), "error" );

    expect( parseObservationDate( value, "a test" ) ).toEqual( failed );

    expect( error ).toHaveBeenCalledWith( expect.stringContaining( "invalid observation date from a test" ) );
  } );
} );

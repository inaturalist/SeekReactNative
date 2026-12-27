import { log } from "../../../react-native-logs.config";
import {
  hasLocation,
  parseCoordinates,
  parsePlace,
  parseRecordedCoordinates,
  truncateCoordinates,
} from "../../../utility/coordinates";

const logError = () => jest.spyOn( log.extend( "coordinates" ), "error" );
const none = { latitude: null, longitude: null };

describe( "hasLocation", () => {
  it.each( [
    [{ latitude: 51.5, longitude: -0.1 }, true],
    [{ latitude: 0, longitude: 32.5 }, true],
    [{ latitude: 51.5, longitude: 0 }, true],
    [none, false],
    [{ latitude: 51.5, longitude: null }, false],
    [{ latitude: null, longitude: 32.5 }, false],
    [null, false],
    [undefined, false],
  ] )( "for %p is %p", ( place, expected ) => {
    expect( hasLocation( place ) ).toBe( expected );
  } );
} );

describe( "parseCoordinates", () => {
  it.each( [
    [0, 32.5],
    [51.5, 0],
    [90, 180],
    [-90, -180],
  ] )( "accepts %s, %s", ( latitude, longitude ) => {
    expect( parseCoordinates( latitude, longitude, "a test" ) ).toEqual( { status: "loaded", data: { latitude, longitude } } );
  } );

  it.each( [
    [90.01, 0],
    [-90.01, 0],
    [0, 180.01],
    [0, -180.01],
    [NaN, 0],
    [0, Infinity],
    ["37.5", 0],
    [37.5, ""],
    [{}, 0],
    [false, 0],
  ] )( "rejects %p, %p, and writes it to the app log", ( latitude, longitude ) => {
    const error = logError();

    expect( parseCoordinates( latitude, longitude, "a test" ) ).toEqual( { status: "failed", error: { type: "coordinates" } } );

    expect( error ).toHaveBeenCalledWith( expect.stringContaining( "invalid coordinates from a test" ) );
  } );

  it.each( [
    [null, null],
    [undefined, undefined],
    [null, 32.5],
    [37.5, undefined],
    [0, 0],
    [-0, 0],
  ] )( "says there is no location for %p, %p", ( latitude, longitude ) => {
    const error = logError();

    expect( parseCoordinates( latitude, longitude, "a test" ) ).toEqual( { status: "loaded", data: none } );

    expect( error ).not.toHaveBeenCalled();
  } );
} );

describe( "parsePlace", () => {
  it.each( [
    [0, 0, null],
    [0, 32.5, { latitude: 0, longitude: 32.5 }],
    [51.5, -0.1, { latitude: 51.5, longitude: -0.1 }],
    [null, null, null],
    [51.5, null, null],
    [91, 0, null],
  ] )( "reads %p, %p as %p", ( latitude, longitude, expected ) => {
    expect( parsePlace( latitude, longitude, "a test" ) ).toEqual( expected );
  } );
} );

describe( "parseRecordedCoordinates", () => {
  it.each( [
    [0, 0, none],
    [0, 32.5, { latitude: 0, longitude: 32.5 }],
    [51.5, 0, { latitude: 51.5, longitude: 0 }],
    [123, 0, none],
  ] )( "reads %p, %p as %p", ( latitude, longitude, expected ) => {
    expect( parseRecordedCoordinates( latitude, longitude, "a test" ) ).toEqual( expected );
  } );
} );

describe( "truncateCoordinates", () => {
  it( "keeps two decimals", () => {
    const parsed = parseRecordedCoordinates( 37.7749, -122.4194, "a test" );
    expect( hasLocation( parsed ) && truncateCoordinates( parsed ) ).toEqual( { latitude: 37.77, longitude: -122.42 } );
  } );
} );

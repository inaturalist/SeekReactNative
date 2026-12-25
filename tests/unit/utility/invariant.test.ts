import { log } from "../../../react-native-logs.config";
import { invariant } from "../../../utility/invariant";

const logError = () => jest.spyOn( log.extend( "invariant" ), "error" );
const setDev = ( dev: boolean ) => Object.assign( global, { __DEV__: dev } );

describe( "invariant", () => {
  afterEach( () => { setDev( true ); } );

  it( "throws in development and tests when the condition does not hold", () => {
    expect( () => invariant( false, "progress is above 100%" ) ).toThrow( "Invariant violation: progress is above 100%" );
  } );

  it( "writes the violation to the app log in release and lets the caller fall back", () => {
    setDev( false );
    const error = logError();

    expect( invariant( false, "progress is above 100%" ) ).toBe( false );

    expect( error ).toHaveBeenCalledTimes( 1 );
    // text, because the logger prints only the message of an Error object, not where it came from
    expect( error ).toHaveBeenCalledWith(
      expect.stringMatching( /Invariant violation: progress is above 100%\n\s+at / )
    );
  } );

  it.each( [true, false] )( "says nothing when the condition holds (__DEV__ %s)", ( dev ) => {
    setDev( dev );
    const error = logError();

    expect( invariant( true, "progress is above 100%" ) ).toBe( true );

    expect( error ).not.toHaveBeenCalled();
  } );
} );

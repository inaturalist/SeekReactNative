import React from "react";
import RNRestart from "react-native-restart";

import AppProviders from "../../components/Providers/AppProviders";
import { log } from "../../react-native-logs.config";
import { fireEvent, render, screen } from "../helpers/renderApp";

const cause = new Error( "the photo has no date" );

const BrokenScreen = () => {
  throw new Error( "could not show the observation", { cause } );
};

describe( "An unexpected error on a screen", () => {
  it( "is logged with its cause, and the user can restart", () => {
    // React reports every error a boundary catches
    const consoleError = jest.spyOn( console, "error" ).mockImplementation( () => {} );
    const logError = jest.spyOn( log.extend( "ErrorBoundary" ), "error" );

    render( <AppProviders><BrokenScreen /></AppProviders> );

    expect( consoleError ).toHaveBeenCalled();
    // text, because the logger prints only the message of an Error object
    const logged = logError.mock.calls.flat().filter( ( part ) => typeof part === "string" ).join( " " );
    expect( logged ).toMatch( /Error: could not show the observation\n\s+at / );
    expect( logged ).toMatch( /Error: the photo has no date\n\s+at / );
    // the component it happened in
    expect( logged ).toMatch( /at BrokenScreen[^]*at ErrorBoundary/ );

    fireEvent.press( screen.getByText( /restart/i ) );
    expect( RNRestart.restart ).toHaveBeenCalledTimes( 1 );
  } );
} );

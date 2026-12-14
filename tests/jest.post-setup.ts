import type Realm from "realm";
import { format } from "util";

// Any console.error fails the test; a test that expects one spies on console.error,
// asserts it, and restores the spy so later tests stay strict.
let consoleErrors: string[] = [];
const originalConsoleError = console.error;
console.error = ( ...args: unknown[] ) => {
  consoleErrors.push( format( ...args ) );
  originalConsoleError( ...args );
};
const failOnConsoleErrors = ( ) => {
  const errors = consoleErrors;
  consoleErrors = [];
  if ( errors.length > 0 ) {
    throw new Error( `Unexpected console.error:\n${errors.join( "\n" )}` );
  }
};
afterEach( failOnConsoleErrors );

// Prevent fake timers from leaking between test files sharing a worker.
afterAll( () => {
  // check late errors first, so a throwing shutdown can't hide them
  failOnConsoleErrors( );
  jest.useRealTimers();
  // the real Realm native binding keeps the event loop alive, so jest never exits
  jest.requireActual<typeof Realm>( "realm" ).shutdown( );
} );

import { execSync } from "child_process";

// Tests, setup files, mocks and helpers are type-checked; e2e/jest.config.js is Detox's runner config.
describe( "test infrastructure", () => {
  it( "is TypeScript", () => {
    const jsFiles = execSync( "git ls-files 'tests/*.js' 'tests/*.jsx' '__mocks__/*.js' '__mocks__/*.jsx' 'e2e/*.js' 'e2e/*.jsx'", {
      encoding: "utf8",
    } )
      .split( "\n" )
      .filter( file => file && file !== "e2e/jest.config.js" );
    expect( jsFiles ).toEqual( [] );
  } );
} );

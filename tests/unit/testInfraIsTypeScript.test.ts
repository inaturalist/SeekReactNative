import { execSync } from "child_process";

// Setup files, mocks and helpers are type-checked; only test files may still be JavaScript.
describe( "test infrastructure", () => {
  it( "is TypeScript", () => {
    const jsFiles = execSync( "git ls-files 'tests/*.js' 'tests/*.jsx' '__mocks__/*.js' '__mocks__/*.jsx'", {
      encoding: "utf8",
    } )
      .split( "\n" )
      .filter( file => file && !/\.test\.jsx?$/.test( file ) );
    expect( jsFiles ).toEqual( [] );
  } );
} );

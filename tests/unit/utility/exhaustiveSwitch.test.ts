import { ESLint } from "eslint";
import path from "path";

import assertNever from "../../../utility/assertNever";

describe( "exhaustive switches over unions", ( ) => {
  it( "fails lint when a switch misses a case", async ( ) => {
    const eslint = new ESLint( { allowInlineConfig: false } );
    const [result] = await eslint.lintFiles( [
      path.join( __dirname, "fixtures/nonExhaustiveSwitch.ts" ),
    ] );
    const errors = result.messages.filter( ( m ) => m.severity === 2 );
    expect( errors.map( ( m ) => m.ruleId ) ).toEqual( ["@typescript-eslint/switch-exhaustiveness-check"] );
    expect( errors[0].message ).toContain( "\"square\"" );
  }, 60000 );

  it( "throws at runtime on an unhandled value", ( ) => {
    // a value the types rule out, as bad runtime data would be
    expect( ( ) => assertNever( "square" as never ) ).toThrow( "Unhandled case: \"square\"" );
  } );
} );

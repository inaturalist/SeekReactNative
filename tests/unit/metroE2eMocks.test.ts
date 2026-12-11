import { execFileSync, execSync } from "child_process";
import { existsSync } from "fs";

const E2E_MOCK = ".e2e-mock.";

// Metro's config loads in plain Node, not the React Native Jest environment
const loadE2eSourceExts = (): string[] => JSON.parse( execFileSync(
  "node",
  ["-e", "require( \"./metro.config.js\" )().then( c => console.log( JSON.stringify( c.resolver.sourceExts ) ) )"],
  { encoding: "utf8", env: { ...process.env, MOCK_MODE: "e2e" } },
) ) as string[];

// Detox builds swap modules for their *.e2e-mock.* siblings through Metro's
// sourceExts; a mock whose extension Metro does not list ships the real module.
describe( "Metro e2e mocks", () => {
  const mockFiles = execSync( "git ls-files '*.e2e-mock.*'", { encoding: "utf8" } )
    .split( "\n" )
    .filter( Boolean );
  const sourceExts = loadE2eSourceExts();

  it( "finds the mocks", () => {
    expect( mockFiles.length ).toBeGreaterThan( 0 );
  } );

  it.each( mockFiles )( "resolves %s in e2e mode", file => {
    const [base, ext] = file.split( E2E_MOCK );
    expect( sourceExts ).toContain( `e2e-mock.${ext}` );
    expect( existsSync( `${base}.${ext}` ) ).toBe( true );
  } );
} );

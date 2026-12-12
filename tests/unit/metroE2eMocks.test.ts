import { execFileSync, execSync } from "child_process";
import { existsSync } from "fs";

const E2E_MOCK = ".e2e-mock.";

const MARKER = "SOURCE_EXTS=";

// Metro's config loads in plain Node, not the React Native Jest environment.
// Only the marked line is parsed, so other output while the config loads is ignored.
const loadE2eSourceExts = (): string[] => {
  const stdout = execFileSync(
    "node",
    ["-e", `require( "./metro.config.js" )().then( c => console.log( "${MARKER}" + JSON.stringify( c.resolver.sourceExts ) ) )`],
    { encoding: "utf8", env: { ...process.env, MOCK_MODE: "e2e" } },
  );
  const line = stdout.split( "\n" ).find( l => l.startsWith( MARKER ) );
  if ( !line ) {
    throw new Error( `metro.config.js printed no ${MARKER} line:\n${stdout}` );
  }
  return JSON.parse( line.slice( MARKER.length ) ) as string[];
};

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

import { readdirSync } from "fs";
import { join, parse } from "path";
import { NativeModules } from "react-native";

// Runs after jest.setup.ts, for tests/integration only: undoes the fakes above the boundary modules,
// so only the network and native modules stay fake.
jest.unmock( "@react-navigation/native" );
jest.unmock( "realm" );

// dev tool that looks for its desktop client and logs an error without one
jest.mock( "@rozenite/react-navigation-plugin", () => ( { useReactNavigationDevTools: () => {} } ) );

// the local collection opens the app's config, so point it at a fresh in-memory Realm for each test file
jest.mock( "../localCollection/models", () => jest.requireActual<object>( "./helpers/inMemoryRealmConfig" ) );

// Every api/ module is replaced by its fake, so a new one can't reach the network unnoticed
readdirSync( join( __dirname, "../api" ) ).filter( ( file ) => !file.endsWith( ".d.ts" ) ).forEach( ( file ) => {
  const name = parse( file ).name;
  jest.doMock( `../api/${name}`, () => {
    const fake = jest.requireActual<Record<string, object | undefined>>( "./helpers/fakeApi" )[name];
    if ( !fake ) { throw new Error( `api/${file} has no fake. Add one to tests/helpers/fakeApi.ts` ); }
    // __esModule keeps `import * as` pointing at this object, so a test's spy reaches the app's calls
    return { __esModule: true, ...fake };
  } );
} );

// Like the device, report the value an animation ended on. The preset's fake leaves it out, so a screen that fades in
// would stay invisible.
interface AnimatedModule {
  startAnimatingNode: (
    animationId: number,
    nodeTag: number,
    config: { toValue: number },
    onEnd: ( result: { finished: boolean; value: number } ) => void
  ) => void;
}
const { NativeAnimatedModule } = NativeModules as { NativeAnimatedModule: AnimatedModule };
NativeAnimatedModule.startAnimatingNode = ( _animationId, _nodeTag, { toValue }, onEnd ) => {
  setTimeout( () => onEnd( { finished: true, value: toValue } ), 16 );
};

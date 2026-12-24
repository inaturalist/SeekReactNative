import { randomUUID } from "crypto";
import { tmpdir } from "os";
import { join } from "path";
import type Realm from "realm";

// The app's Realm config pointed at a fresh in-memory Realm. A test file that uses the real Realm swaps it in with
// jest.unmock( "realm" ); jest.mock( "<path to>/localCollection/models", () => jest.requireActual<object>( "tests/helpers/inMemoryRealmConfig" ) );
const actual = jest.requireActual<{ default: Realm.Configuration }>( "../../localCollection/models" );

export default { ...actual.default, inMemory: true, path: join( tmpdir(), `localCollection-${randomUUID()}.realm` ) };

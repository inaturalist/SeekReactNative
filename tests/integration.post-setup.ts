import AsyncStorage from "@react-native-async-storage/async-storage";
import { cleanup } from "@testing-library/react-native/pure";
import type Realm from "realm";

import { openEmptyLocalCollection } from "./helpers/localCollection";

// holding the realm open keeps the in-memory data alive between module calls
let realm: Realm;

// Every test starts as a new install. A test of the first launch needs fake timers: the splash screen sets up the badges
// 3 seconds later, even when the test is over by then
beforeEach( async () => {
  await AsyncStorage.clear();
  realm = await openEmptyLocalCollection();
} );

// unmounts right after the test: the library's own cleanup first waits a tick, in which a navigation transition that
// just finished would update outside act()
afterEach( cleanup );

// undoes setToday
afterEach( () => { jest.useRealTimers(); } );

afterAll( async () => {
  // a screen transition the last test started reports its end 16 ms later, which crashes once jest has torn the file down
  await new Promise( ( resolve ) => { setTimeout( resolve, 50 ); } );
  realm?.close();
} );

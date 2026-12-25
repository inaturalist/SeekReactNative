import * as fc from "fast-check";
import { runInThisContext } from "vm";

// Jest gives tests a copy of process.env, but Date reads the zone from the real one.
const realProcess = runInThisContext( "process" ) as typeof process;

// Sets the zone Date uses. RNLocalize.getTimeZone is mocked, so a test that needs it sets it too.
// Affects the whole Jest worker, so put it back with setTimeZone( "UTC" ) after the test.
const setTimeZone = ( timeZone: string ) => {
  realProcess.env.TZ = timeZone;
};

// Typed here and not with the "es2022.intl" lib, which would allow it in the app too, where Hermes may lack it.
const { supportedValuesOf } = Intl as typeof Intl & { supportedValuesOf: ( key: "timeZone" ) => string[] };
const anyTimeZone = fc.constantFrom( ...supportedValuesOf( "timeZone" ) );

export { anyTimeZone, setTimeZone };

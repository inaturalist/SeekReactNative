import * as fc from "fast-check";

// The same cases on every run, so that two scores can be compared; the shortest failing case is of no use here
fc.configureGlobal( { seed: 1, endOnFailure: true } );

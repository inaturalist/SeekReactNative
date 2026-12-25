import type { ApiError, AsyncResult, LocalCollectionError, LocationError, SettledResult } from "../types/asyncResult";

const toApiError = ( e: unknown ): ApiError => {
  // the server answers with HTML while it is down: JSON Parse error: Unrecognized token '<'
  if ( e instanceof SyntaxError ) { return { type: "downtime" }; }
  if ( e instanceof Error && e.message === "Network request failed" ) { return { type: "offline" }; }
  return { type: "unknown" };
};

const settle = async <Data, Failure>(
  request: Promise<Data>,
  what: string,
  toFailure: ( e: unknown ) => Failure,
): Promise<SettledResult<Data, Failure>> => {
  try {
    return { status: "loaded", data: await request };
  } catch ( e ) {
    console.log( e, `failed: ${what}` );
    return { status: "failed", error: toFailure( e ) };
  }
};

// Each turns a rejection into a failed result. `what` is for the console.
const settleApi = <Data>( request: Promise<Data>, what: string ) => settle( request, what, toApiError );

const settleLocal = <Data>( request: Promise<Data>, what: string ) => (
  settle( request, what, ( ): LocalCollectionError => ( { type: "unreadable" } ) )
);

const settleLocation = <Data>( request: Promise<Data>, what: string ) => (
  settle( request, what, ( ): LocationError => ( { type: "location" } ) )
);

// For a screen that looks the same while the data loads and when that failed
const loadedOr = <Data, Fallback>( result: AsyncResult<Data, unknown>, fallback: Fallback ): Data | Fallback => (
  result.status === "loaded" ? result.data : fallback
);

// State update for data that is fetched again: a failure does not take away what is on the screen
const keepLoaded = <Data, Failure>( next: SettledResult<Data, Failure> ) => (
  ( previous: AsyncResult<Data, Failure> ): AsyncResult<Data, Failure> => (
    next.status === "failed" && previous.status === "loaded" ? previous : next
  )
);

export {
  keepLoaded,
  loadedOr,
  settle,
  settleApi,
  settleLocal,
  settleLocation,
  toApiError,
};

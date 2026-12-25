// How a request ended
export type SettledResult<Data, Failure> =
  | { status: "failed"; error: Failure }
  | { status: "loaded"; data: Data };

// Data that has to be fetched first. Switch over the status: the data exists only once it has loaded.
export type AsyncResult<Data, Failure> = { status: "loading" } | SettledResult<Data, Failure>;

// Why a call to the iNaturalist API failed
export interface ApiError {
  // offline: no connection; downtime: the server is down
  type: "offline" | "downtime" | "unknown";
}

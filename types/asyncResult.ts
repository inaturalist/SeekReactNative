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

// Why the local collection could not be read
export interface LocalCollectionError { type: "unreadable" }

// The observation has no photo, or its file could not be read
export interface PhotoError { type: "noPhoto" }

// The log files could not be read
export interface LogFilesError { type: "logFiles" }

// Coordinates that are no numbers or out of range
export interface CoordinatesError { type: "coordinates" }

// The device gave no location, or no name for one
export interface LocationError { type: "location" }

// A date that doesn't exist, or that stands for none, like 1970-01-01 00:00:00
export interface ObservationDateError { type: "observationDate" }

// A taxon id that is no positive whole number
export interface TaxonIdError { type: "taxonId" }

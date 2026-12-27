import { log } from "../react-native-logs.config";
import type { CoordinatesError, SettledResult } from "../types/asyncResult";

const logger = log.extend( "coordinates" );

declare const brand: unique symbol;
// Degrees within range. Only parseCoordinates makes them from numbers, so never cast to these types.
export type Latitude = number & { readonly [brand]: "latitude" };
export type Longitude = number & { readonly [brand]: "longitude" };

export interface Coordinates {
  latitude: Latitude;
  longitude: Longitude;
}
interface NoCoordinates {
  latitude: null;
  longitude: null;
}
// Check with hasLocation: 0 is a coordinate, as on the equator
export type MaybeCoordinates = Coordinates | NoCoordinates;

const noCoordinates: NoCoordinates = { latitude: null, longitude: null };

const isMissing = ( value: unknown ) => value === null || value === undefined;

// Whether there is a location. Every check goes through here, so none of them mistakes 0 for a missing coordinate.
// It says nothing about the location permission, or whether the numbers are in range: parseCoordinates checks that.
const hasLocation = <Place extends { latitude: number | null; longitude: number | null }>(
  place: Place | null | undefined
): place is Place & { latitude: number; longitude: number } =>
  !isMissing( place?.latitude ) && !isMissing( place?.longitude );

const isWithin = ( value: unknown, limit: number ) => typeof value === "number" && Math.abs( value ) <= limit;
const isLatitude = ( value: unknown ): value is Latitude => isWithin( value, 90 );
const isLongitude = ( value: unknown ): value is Longitude => isWithin( value, 180 );

// 0, 0 stands for no location, wherever it comes from: some cameras write it without a GPS fix, Seek stored it until
// May 2020, and observations were posted there by mistake.
// source says in the app log where the invalid coordinates came from
const parseCoordinates = (
  latitude: unknown,
  longitude: unknown,
  source: string
): SettledResult<MaybeCoordinates, CoordinatesError> => {
  // one without the other is no place
  if ( isMissing( latitude ) || isMissing( longitude ) ) { return { status: "loaded", data: noCoordinates }; }
  if ( latitude === 0 && longitude === 0 ) { return { status: "loaded", data: noCoordinates }; }
  if ( isLatitude( latitude ) && isLongitude( longitude ) ) { return { status: "loaded", data: { latitude, longitude } }; }

  logger.error( `invalid coordinates from ${source}: ${String( latitude )}, ${String( longitude )}` );
  return { status: "failed", error: { type: "coordinates" } };
};

// null for invalid coordinates and for no location
const parsePlace = ( latitude: unknown, longitude: unknown, source: string ): Coordinates | null => {
  const parsed = parseCoordinates( latitude, longitude, source );
  return parsed.status === "loaded" && hasLocation( parsed.data ) ? parsed.data : null;
};

// For a photo or the local collection, where invalid coordinates count as no location too
const parseRecordedCoordinates = ( latitude: unknown, longitude: unknown, source: string ): MaybeCoordinates => {
  const parsed = parseCoordinates( latitude, longitude, source );
  return parsed.status === "loaded" ? parsed.data : noCoordinates;
};

// two decimals, about a kilometre; what was in range stays in range
const truncateCoordinates = ( { latitude, longitude }: Coordinates ): Coordinates => ( {
  latitude: Number( latitude.toFixed( 2 ) ) as Latitude,
  longitude: Number( longitude.toFixed( 2 ) ) as Longitude,
} );

export {
  hasLocation,
  noCoordinates,
  parseCoordinates,
  parsePlace,
  parseRecordedCoordinates,
  truncateCoordinates,
};

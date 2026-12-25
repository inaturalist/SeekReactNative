import type { ExifTags } from "@lodev09/react-native-exify";
import * as Exify from "@lodev09/react-native-exify";

import { log } from "../react-native-logs.config";
import type { PhotoError, SettledResult } from "../types/asyncResult";
import { loadedOr } from "./asyncResult";
import type { MaybeCoordinates } from "./coordinates";
import { parseRecordedCoordinates } from "./coordinates";
import type { ObservationDate } from "./observationDate";
import { parseObservationDate } from "./observationDate";

const logger = log.extend( "parseExif" );

interface PhotoExif {
  coordinates: MaybeCoordinates;
  // null when the photo has none, or an invalid one
  date: ObservationDate | null;
}

// a reference of S or W makes it negative; subtracted, because -0 is not 0 to everyone
const signed = ( degrees: number | undefined, isNegative: boolean ) => (
  degrees !== undefined && isNegative ? 0 - degrees : degrees
);

const parseTags = ( tags: ExifTags ): PhotoExif => ( {
  coordinates: parseRecordedCoordinates(
    signed( tags.GPSLatitude, tags.GPSLatitudeRef === "S" ),
    signed( tags.GPSLongitude, tags.GPSLongitudeRef === "W" ),
    "the photo"
  ),
  date: loadedOr( parseObservationDate( tags.DateTimeOriginal, "the photo" ), null )
    ?? loadedOr( parseObservationDate( tags.DateTime, "the photo" ), null ),
} );

// The picker gives a local copy of the photo. On Android 10+ the copy only has GPS EXIF with the permission that
// GalleryButton asks for: https://github.com/react-native-image-picker/react-native-image-picker/pull/2365
const readPhotoExif = async ( uri: string ): Promise<SettledResult<PhotoExif, PhotoError>> => {
  try {
    const tags = await Exify.read( uri.startsWith( "/" ) ? `file://${uri}` : uri );
    return { status: "loaded", data: parseTags( tags ?? {} ) };
  } catch ( e ) {
    logger.error( `couldn't read the EXIF of a photo: ${String( e )}` );
    return { status: "failed", error: { type: "noPhoto" } };
  }
};

export default readPhotoExif;

import { Platform } from "react-native";

import type { ObservationImage } from "../components/Providers/ObservationProvider";
import { log } from "../react-native-logs.config";
import { checkLocationPermissions } from "./androidHelpers.android";
import type { Coords, TruncatedCoords } from "./locationHelpers";
import { fetchTruncatedUserLocation, fetchUserLocation, truncateCoordinates } from "./locationHelpers";

const logger = log.extend( "resultsHelpers.js" );

const setImageCoords = (
  coords: TruncatedCoords,
  image: Image,
): Image => {
  if ( coords )  {
    image.latitude = coords.latitude;
    image.longitude = coords.longitude;
  }

  return image;
};

const setPreciseImageCoords = (
  coords: Coords,
  image: Image,
): Image => {
  if ( coords )  {
    // keeping the lat/lng that we store in realm truncated even if the user is logged in
    image.latitude = truncateCoordinates( coords.latitude );
    image.longitude = truncateCoordinates( coords.longitude );

    // preciseCoords are only used by PostScreen / upload to iNat flow
    image.preciseCoords = coords;
  }

  return image;
};

type Image = Omit<ObservationImage, "errorCode">;

// this is only being called from AR camera
const fetchImageLocationOrErrorCode = async ( image: Image, login: string | null ): Promise<{ image: Image; errorCode: number }> => {
  const fetchLocation = async ( ) => {
    try {
      if ( !login ) {
        const coords = await fetchTruncatedUserLocation( );
        logger.debug( "fetchTruncatedUserLocation resolved" );
        return { image: setImageCoords( coords, image ), errorCode: 0 };
      } else {
        const preciseCoords = await fetchUserLocation( );
        logger.debug( "fetchUserLocation resolved" );
        // if user is logged in, fetch their untruncated coords and accuracy too
        return { image: setPreciseImageCoords( preciseCoords, image ), errorCode: 0 };
      }
    } catch ( code ) {
      // geolocation rejects with its numeric error code; anything else gets the timeout (3) message
      const errorCode = typeof code === "number" ? code : 3;
      if ( !login ) {
        return {
          image,
          errorCode,
        };
      } else {
        return {
          image: {
            ...image,
            preciseCoords: {
              latitude: null,
              longitude: null,
              accuracy: null,
            },
          },
          errorCode,
        };
      }
    }
  };

  if ( Platform.OS === "ios" ) {
    return await fetchLocation( );
  } else {
    const permissionAndroid = await checkLocationPermissions( );
    logger.debug( "checkLocationPermissions resolved" );
    // need to specify permission check only for android
    if ( permissionAndroid === true ) {
      return await fetchLocation( );
    } else {
      return { image, errorCode: 1 };
    }
  }
};

export {
  fetchImageLocationOrErrorCode,
  setImageCoords,
};

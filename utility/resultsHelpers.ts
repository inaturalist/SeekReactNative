import { Platform } from "react-native";

import { log } from "../react-native-logs.config";
import type { LocatedImage } from "../types/domain";
import { checkLocationPermissions } from "./androidHelpers.android";
import { noCoordinates, truncateCoordinates } from "./coordinates";
import { fetchTruncatedUserLocation, fetchUserLocation } from "./locationHelpers";

const logger = log.extend( "resultsHelpers.js" );

// this is only being called from AR camera
const fetchImageLocationOrErrorCode = async ( image: LocatedImage, login: string | null ): Promise<{ image: LocatedImage; errorCode: number }> => {
  const fetchLocation = async ( ) => {
    try {
      if ( !login ) {
        const coords = await fetchTruncatedUserLocation( );
        logger.debug( "fetchTruncatedUserLocation resolved" );
        return { image: { ...image, ...coords }, errorCode: 0 };
      } else {
        const preciseCoords = await fetchUserLocation( );
        logger.debug( "fetchUserLocation resolved" );
        // the local collection gets truncated coordinates even if the user is logged in; the precise ones are for posting to iNat
        return { image: { ...image, ...truncateCoordinates( preciseCoords ), preciseCoords }, errorCode: 0 };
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
            preciseCoords: { ...noCoordinates, accuracy: null },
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
};

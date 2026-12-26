import type { AlertButton } from "react-native";
import { Alert, Linking, Platform } from "react-native";
import type { GeocodeResult } from "react-native-geocoder";
import Geocoder from "react-native-geocoder";
import Geolocation from "react-native-geolocation-service";

import i18n from "../i18n";
import { onlyCheckLocationPermissions } from "./androidHelpers.android";
import type { Coordinates } from "./coordinates";
import { parsePlace, truncateCoordinates } from "./coordinates";

export type Coords = Coordinates & { accuracy: number };

const requestiOSPermissions = async ( ): Promise<Geolocation.AuthorizationResult | undefined> => {
  if ( Platform.OS === "ios" ) {
    const permission = await Geolocation.requestAuthorization( "whenInUse" );
    return permission;
  }
};

const checkLocationPermissionGranted = async( ): Promise<boolean> => {
  if ( Platform.OS === "android" ) {
    return await onlyCheckLocationPermissions();
  } else {
    const permission = await requestiOSPermissions();
    return permission === "granted";
  }
}

// how react-native-geolocation-service says that there is no position, also used for an invalid one
const POSITION_UNAVAILABLE = 2;

const fetchUserLocation = ( enableHighAccuracy: boolean = false ): Promise<Coords> => (
  new Promise( ( resolve, reject ) => {
    Geolocation.getCurrentPosition( ( { coords } ) => {
      const place = parsePlace( coords.latitude, coords.longitude, "the device" );
      if ( place ) { resolve( { ...place, accuracy: coords.accuracy } ); } else { reject( POSITION_UNAVAILABLE ); }
    }, ( { code } ) => {
      reject( code );
    }, {
      // enableHighAccuracy to use GPS instead of Wifi location (i.e. cell towers )
      // on error (particular Android devices), try again with enableHighAccuracy = false
      enableHighAccuracy,
      showLocationDialog: false,
      maximumAge: 20000,
      // added timeout and removed requestiOSPermissions for precise locations
      // since this sometimes wasn't resolving or rejecting
      timeout: 7000,
    } );
  } )
);

const fetchTruncatedUserLocation = ( ): Promise<Coordinates> => (
  new Promise( ( resolve, reject ) => {
    // not awaited: a second request while the prompt is open leaves the first one without an answer
    void requestiOSPermissions();
    Geolocation.getCurrentPosition( ( { coords } ) => {
      const place = parsePlace( coords.latitude, coords.longitude, "the device" );
      if ( place ) { resolve( truncateCoordinates( place ) ); } else { reject( POSITION_UNAVAILABLE ); }
    }, ( { code } ) => {
      reject( code );
      // remove annoying Google location accuracy popup on older Android devices
    }, {
      timeout: 7000,
      showLocationDialog: false,
      maximumAge: 5000,
    } );
  } )
);

const setPlaceName = ( results: GeocodeResult[] ): string | null => {
  let placeName: string | null = null;

  const { locality, subAdminArea, adminArea, country, feature } = results[0];

  // we could get as specific as sublocality here, but a lot of the results are
  // too specific to be helpful in the U.S. at least. neighborhoods, parks, etc.
  if ( locality ) {
    placeName = locality;
  } else if ( subAdminArea ) {
    placeName = subAdminArea;
  } else if ( adminArea ) {
    placeName = adminArea;
  } else if ( country ) {
    placeName = country;
  } else if ( feature ) {
    // this one shows non-land areas like Channels, Seas, Oceans
    placeName = feature;
  }
  return placeName;
};

const fetchLocationName = ( lat: number | null, lng: number | null ): Promise<string | null> => (
  new Promise( ( resolve, reject ) => {
    Geocoder.geocodePosition( { lat, lng } ).then( ( results ) => {
      if ( results.length === 0 ) {
        resolve( null );
      }

      const placeName = setPlaceName( results );
      resolve( placeName );
    } ).catch( ( e: unknown ) => {
      reject( e );
    } );
  } )
);

// null when there is no such place, or it could not be looked up
const fetchCoordsByLocationName = async ( location: string ): Promise<( Coordinates & { placeName: string } ) | null> => {
  try {
    const results = await Geocoder.geocodeAddress( location );
    if ( results.length === 0 ) { return null; }

    const placeName = setPlaceName( results );
    const { lat, lng } = results[0].position;
    const place = parsePlace( lat, lng, "the geocoder" );

    return placeName && place ? { ...place, placeName } : null;
  } catch ( e ) {
    console.log( e, "couldn't fetch coords by location name" );
    return null;
  }
};

const createLocationAlert = ( errorCode: number ): void => {
  let body: string;
  const button: AlertButton[] = [{ text: i18n.t( "posting.ok" ), style: "default" }];

  if ( errorCode === 1 ) {
    body = i18n.t( "results.error_location" );
    if ( Platform.OS === "android" ) {
      button.unshift( {
        text: i18n.t( "results.enable_location_button" ),
        onPress: () => Linking.openSettings(),
      } );
    }
  } else if ( errorCode === 2 ) {
    body = i18n.t( "results.error_gps" );
  } else {
    body = i18n.t( "results.error_timeout" );
  }

  Alert.alert( i18n.t( "results.enable_location" ), body, button );
};

const createAlertUserLocationOnMaps = ( errorCode: number ): void => {
  let body: string;
  const button: AlertButton[] = [{ text: i18n.t( "posting.ok" ), style: "default" }];

  if ( errorCode === 1 ) {
    body = i18n.t( "species_nearby.no_location" );
    if ( Platform.OS === "android" ) {
      button.unshift( {
        text: i18n.t( "results.enable_location_button" ),
        onPress: () => Linking.openSettings(),
      } );
    }
  } else if ( errorCode === 2 ) {
    body = i18n.t( "species_nearby.no_gps" );
  } else if ( errorCode === 5 ) {
    body = i18n.t( "species_nearby.error_alert_location_services" );
  } else {
    body = i18n.t( "species_nearby.location_timeout" );
  }

  Alert.alert( "", body, button );
};

export {
  checkLocationPermissionGranted,
  createAlertUserLocationOnMaps,
  createLocationAlert,
  fetchCoordsByLocationName,
  fetchLocationName,
  fetchTruncatedUserLocation,
  fetchUserLocation,
};

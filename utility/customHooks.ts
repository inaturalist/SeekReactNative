import NetInfo from "@react-native-community/netinfo";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import type { RefObject } from "react";
import { useCallback, useEffect, useState } from "react";
import type { AppStateStatus, ScrollView } from "react-native";
import { AppState, Platform } from "react-native";

import { searchObservations } from "../api/observations";
import i18n from "../i18n";
import { saveObservationCount } from "../localCollection/login";
import { speciesCount } from "../localCollection/observations";
import type { ApiError, AsyncResult, LocalCollectionError, LocationError, SettledResult } from "../types/asyncResult";
import { checkLocationPermissions } from "./androidHelpers.android";
import { settleApi, settleLocal, settleLocation } from "./asyncResult";
import type { Coordinates } from "./coordinates";
import { useAsyncResult } from "./customHooks/useAsyncResult";
import { fetchLocationName, fetchTruncatedUserLocation } from "./locationHelpers";

const useScrollToTop = (
  scrollView: RefObject<ScrollView | null>,
  navigation: NavigationProp<ParamListBase>,
  route?: string
) => {
  const scrollToTop = useCallback( () => {
    if ( scrollView && scrollView.current !== null ) {
      scrollView.current.scrollTo( {
        x: 0, y: 0, animated: Platform.OS === "android",
      } );
    }
  }, [scrollView] );

  useEffect( () => {
    const unsubscribe = navigation.addListener( "focus", () => {
      if ( route !== "Challenges" ) {
        scrollToTop();
      }
    } );

    return unsubscribe;
  }, [route, navigation, scrollToTop] );
};

const useLocationName = ( latitude: number | null, longitude: number | null ): AsyncResult<string, LocationError> => {
  const [location, setLocation] = useState<AsyncResult<string, LocationError>>( { status: "loading" } );

  useEffect( () => {
    let isCurrent = true;

    // reverseGeocodeLocation
    void settleLocation(
      fetchLocationName( latitude, longitude )
        .then( ( name ) => name ?? i18n.t( "location_picker.undefined" ) ), // for oceans
      "location name"
    ).then( ( result ) => {
      if ( isCurrent ) { setLocation( result ); }
    } );

    return () => {
      isCurrent = false;
    };
  }, [latitude, longitude] );

  return location;
};

const useLocationPermission = (): boolean | null => {
  const [granted, setGranted] = useState<boolean | null>( null );

  useEffect( () => {
    let isCurrent = true;

    const fetchPermissionStatus = async () => {
      try {
        const status = await checkLocationPermissions();
        if ( isCurrent ) {
          setGranted( status );
        }
      } catch ( _e ) {
        if ( isCurrent ) {
          setGranted( false );
        }
      }
    };

    if ( Platform.OS === "android" ) {
      void fetchPermissionStatus();
    }
    return () => {
      isCurrent = false;
    };
  }, [] );
  return granted;
};

const useTruncatedUserCoords = ( granted: boolean | null ): AsyncResult<Coordinates, LocationError> => {
  const [coords, setCoords] = useState<AsyncResult<Coordinates, LocationError>>( { status: "loading" } );
  const locationDenied = Platform.OS === "android" && !granted;
  const latitude = coords.status === "loaded" ? coords.data.latitude : null;

  // set while rendering when Android location permission is missing; granted is null until that is known
  if ( locationDenied && granted === false && coords.status !== "failed" ) {
    setCoords( { status: "failed", error: { type: "location" } } );
  }

  useEffect( ( ) => {
    let isCurrent = true;

    const fetchCoords = async ( ) => {
      const result = await settleLocation( fetchTruncatedUserLocation( ), "user location" );
      // this stops this hook from rerunning a bunch of times
      if ( isCurrent && !( result.status === "loaded" && result.data.latitude === latitude ) ) {
        setCoords( result );
      }
    };

    // granted stays a dependency so coords are fetched again when the permission changes
    if ( !locationDenied ) {
      void fetchCoords( );
    }

    return ( ) => {
      isCurrent = false;
    };
  }, [granted, locationDenied, latitude] );

  return coords;
};

const useInternetStatus = ( ): boolean => {
  const [internet, setInternet] = useState<boolean>( true );

  useEffect( ( ) => {
    let isCurrent = true;

    const checkForInternet = async ( ) => {
      const { type } = await NetInfo.fetch( );

      if ( isCurrent ) {
        if ( type === "none" || type === "unknown" ) {
          setInternet( false );
        } else {
          setInternet( true );
        }
      }
    };

    void checkForInternet( );
    return ( ) => {
      isCurrent = false;
    };
  }, [] );

  return internet;
};

const useUploadedObservationCount = ( {
  login,
  username,
  year,
  triggerReload,
}: {
  login: string | null;
  username: string | null | undefined;
  year?: number;
  triggerReload?: boolean;
} ): AsyncResult<number, ApiError | LocalCollectionError> => useAsyncResult( useCallback( () => {
  if ( !login || !username ) { return null; }

  const fetchObservationsMadeViaSeek = async ( ): Promise<SettledResult<number, ApiError | LocalCollectionError>> => {
    // TODO: rewrite to not use API request but local data only, otherwise data from other phones (but same login) would also show here
    const count = await settleApi( searchObservations( {
      oauth_application_id: 333,
      user_id: username,
      ...( year && { year } ),
    } ).then( ( { total_results } ) => total_results ), "the number of posted observations" );

    return count.status === "loaded" && !year
      ? settleLocal( saveObservationCount( count.data ), "saving the number of posted observations" )
      : count;
  };
  return fetchObservationsMadeViaSeek( );
}, [login, username, year] ), triggerReload );

const loadSpeciesCount = ( ) => settleLocal( speciesCount( ), "species count" );

// TODO: this is the same as in useFetchAchievements
const useSpeciesCount = (): AsyncResult<number, LocalCollectionError> => useAsyncResult( loadSpeciesCount );

const useIsForeground = (): boolean => {
  const [isForeground, setIsForeground] = useState<boolean>( true );

  useEffect( () => {
    const onChange = ( state: AppStateStatus ): void => {
      setIsForeground( state === "active" );
    };
    const listener = AppState.addEventListener( "change", onChange );
    return () => listener.remove();
  }, [setIsForeground] );

  return isForeground;
};

export {
  useInternetStatus,
  useIsForeground,
  useLocationName,
  useLocationPermission,
  useScrollToTop,
  useSpeciesCount,
  useTruncatedUserCoords,
  useUploadedObservationCount,
};

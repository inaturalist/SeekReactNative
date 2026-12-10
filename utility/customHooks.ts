import NetInfo from "@react-native-community/netinfo";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import type { RefObject } from "react";
import { useCallback, useEffect, useState } from "react";
import type { AppStateStatus, ScrollView } from "react-native";
import { AppState, Platform } from "react-native";
import Realm from "realm";

import { searchObservations } from "../api/observations";
import i18n from "../i18n";
import realmConfig from "../models";
import LoginRealm from "../models/LoginRealm";
import TaxonRealm from "../models/TaxonRealm";
import { checkLocationPermissions } from "./androidHelpers.android";
import type { TruncatedCoords } from "./locationHelpers";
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

const useLocationName = ( latitude: number | null, longitude: number | null ): string | null => {
  const [location, setLocation] = useState<string | null>( null );

  useEffect( () => {
    let isCurrent = true;

    // reverseGeocodeLocation
    fetchLocationName( latitude, longitude ).then( ( locationName: string | null ) => {
      if ( isCurrent ) {
        if ( locationName === null ) {
          setLocation( i18n.t( "location_picker.undefined" ) ); // for oceans
        } else {
          setLocation( locationName );
        }
      }
    } ).catch( () => {
      if ( isCurrent ) {
        setLocation( null );
      }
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
      fetchPermissionStatus();
    }
    return () => {
      isCurrent = false;
    };
  }, [] );
  return granted;
};

const useTruncatedUserCoords = ( granted: boolean | null ): TruncatedCoords | null => {
  const [coords, setCoords] = useState<TruncatedCoords | null>( null );
  const locationDenied = Platform.OS === "android" && !granted;

  // reset while rendering when Android location permission is missing
  if ( locationDenied && coords ) {
    setCoords( null );
  }

  useEffect( ( ) => {
    let isCurrent = true;

    const fetchCoords = async ( ) => {
      try {
        const userCoords = await fetchTruncatedUserLocation( );

        // this stops this hook from rerunning a bunch of times
        if ( !coords || ( userCoords.latitude !== coords.latitude ) ) {
          if ( isCurrent ) {
            setCoords( userCoords );
          }
        }
      } catch ( _e ) {
        setCoords( null );
      }
    };

    // granted stays a dependency so coords are fetched again when the permission changes
    if ( !locationDenied ) {
      fetchCoords( );
    }

    return ( ) => {
      isCurrent = false;
    };
  }, [granted, locationDenied, coords] );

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

    checkForInternet( );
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
} ): number | null => {
  const [observationCount, setObservationCount] = useState<number | null>( null );

  const updateSavedLogin = async ( newCount: number ) => {
    try {
      const realm = await Realm.open( realmConfig );
      const savedLogin = realm.objects( LoginRealm );

      if ( savedLogin[0].observationCount !== newCount ) {
        realm.write( () => {
          savedLogin[0].observationCount = newCount;
        } );
      }
      return savedLogin[0].observationCount;
    } catch ( _e ) {
      console.log( "couldn't update saved login" );
    }
  };

  useEffect( () => {
    let isCurrent = true;

    const fetchObservationsMadeViaSeek = async ( userId: string ) => {
      // TODO: rewrite to not use API request but local data only, otherwise data from other phones (but same login) would also show here
      const params: { oauth_application_id: number; user_id: string; year?: number } = {
        oauth_application_id: 333,
        user_id: userId,
      };
      if ( year ) {
        params.year = year;
      }
      const response = await searchObservations( params );

      let count: number | undefined = response.total_results;
      if ( !year ) {
        count = await updateSavedLogin( count );
      }

      if ( isCurrent ) {
        setObservationCount( count ?? null );
      }
    };

    if ( login && username ) {
      fetchObservationsMadeViaSeek( username );
    }

    return () => {
      isCurrent = false;
    };
  }, [login, username, year, triggerReload] );

  return observationCount;
};

// TODO: this is the same as in useFetchAchievements
const useSpeciesCount = (): number | null => {
  const [speciesCount, setSpeciesCount] = useState<number | null>( null );
  useEffect( () => {
    const fetchSpeciesCount = async () => {
      try {
        const realm = await Realm.open( realmConfig );
        const count = realm.objects( TaxonRealm ).length;
        setSpeciesCount( count );
      } catch ( e ) {
        console.log( e, "couldn't open realm for fetching species count" );
      }
    };
    fetchSpeciesCount();
  }, [] );

  return speciesCount;
};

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

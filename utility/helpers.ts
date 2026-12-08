import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import rs from "jsrsasign";
import * as RNLocalize from "react-native-localize";
import Realm from "realm";

import i18n from "../i18n";
import realmConfig from "../models/index";
import TaxonRealm from "../models/TaxonRealm";
import EnvConfig from "./envConfig";

const checkForInternet = ( ): Promise<string | null> => (
  new Promise( ( resolve ) => {
    NetInfo.fetch().then( ( { type } ) => {
      resolve( type );
    } ).catch( ( ) => {
      resolve( null );
    } );
  } )
);

const capitalizeNames = ( name: string | null ): string | undefined => {
  if ( name === null ) {
    return;
  }
  const titleCaseName = name.split( " " )
    .map( ( string ) => string.charAt( 0 ).toUpperCase() + string.substring( 1 ) )
    .join( " " );
  return titleCaseName;
};

const shuffleList = <T>( list: T[] ): T[] => {
  const newList = list;

  for ( let i = list.length - 1; i > 0; i -= 1 ) {
    const j = Math.floor( Math.random() * ( i + 1 ) );
    [newList[i], newList[j]] = [list[j], list[i]];
  }

  return newList;
};

const HAS_LAUNCHED = "has_launched";

const setAppLaunched = ( ) => {
  AsyncStorage.setItem( HAS_LAUNCHED, "true" );
};

const checkIfFirstLaunch = async ( ): Promise<boolean> => {
  try {
    const hasLaunched = await AsyncStorage.getItem( HAS_LAUNCHED );
    if ( hasLaunched === null ) {
      setAppLaunched();
      return true;
    }
    return false;
  } catch ( _error ) {
    return false;
  }
};

const CAMERA_LAUNCHED = "camera_launched";

const setCameraLaunched = ( boolean: boolean ) => {
  AsyncStorage.setItem( CAMERA_LAUNCHED, boolean.toString() );
};

const checkIfCameraLaunched = async ( ): Promise<boolean> => {
  try {
    const cameraLaunched = await AsyncStorage.getItem( CAMERA_LAUNCHED );
    if ( cameraLaunched === null || cameraLaunched === "false" ) {
      setCameraLaunched( true );
      return true;
    }
    return false;
  } catch ( _error ) {
    return false;
  }
};

const CARD_SHOWN = "card_shown";

const setCardShown = ( ) => {
  AsyncStorage.setItem( CARD_SHOWN, "true" );
};

const checkIfCardShown = async ( ): Promise<boolean> => {
  try {
    const hasShown = await AsyncStorage.getItem( CARD_SHOWN );
    if ( hasShown === null ) {
      setCardShown();
      return true;
    }
    return false;
  } catch ( _error ) {
    return false;
  }
};

export enum StoredRoutes {
  Achievements = "Achievements",
  ChallengeDetails = "ChallengeDetails",
  Home = "Home",
  Match = "Match",
  Observations = "Observations",
  SeekYearInReview = "SeekYearInReview",
  SideMenu = "SideMenu",
}

const setRoute = ( route: StoredRoutes ) => {
  AsyncStorage.setItem( "route", route );
};

const isStoredRoute = ( route: string | null ): route is StoredRoutes => (
  Object.values<string | null>( StoredRoutes ).includes( route )
);

const getRoute = async ( ): Promise<StoredRoutes | null> => {
  try {
    const route = await AsyncStorage.getItem( "route" );
    return isStoredRoute( route ) ? route : null;
  } catch ( _error ) {
    return null;
  }
};

const fetchNumberSpeciesSeen = ( ): Promise<number> => (
  new Promise( ( resolve ) => {
    Realm.open( realmConfig )
      .then( ( realm ) => {
        const { length } = realm.objects( TaxonRealm );
        resolve( length );
      } ).catch( ( ) => {
        resolve( 0 );
      } );
  } )
);

/**
 * Encodes a JWT. Lifted from react-native-jwt-io
 * https://github.com/maxweb4u/react-native-jwt-io/blob/7f926da46ff536dbb531dd8ae7177ab4ff28c43f/src/jwt.js#L21
 */
const encodeJWT = ( payload: object, key: string, algorithm?: string ) => {
  algorithm = typeof algorithm !== "undefined"
    ? algorithm
    : "HS256";
  return rs.KJUR.jws.JWS.sign(
    algorithm,
    JSON.stringify( { alg: algorithm, typ: "JWT" } ),
    JSON.stringify( payload ),
    key
  );
};

const createJwtToken = ( ): string => {
  const claims = {
    application: "SeekRN",
    exp: new Date().getTime() / 1000 + 300,
  };

  const token = encodeJWT( claims, EnvConfig.jwtSecret, "HS512" );
  return token;
};

const localizeNumber = ( number: number ): string => {
  const { decimalSeparator, groupingSeparator } = RNLocalize.getNumberFormatSettings();
  // formatNumber applies no defaults; these are the values it fell back to when they were omitted
  return i18n.formatNumber( number, {
    precision: 0,
    delimiter: groupingSeparator,
    separator: decimalSeparator,
    format: "%n",
    negativeFormat: "-%n",
    roundMode: "default",
    significant: false,
    stripInsignificantZeros: false,
    raise: false,
    unit: "",
  } );
};

const localizePercentage = ( number: number ): string => i18n.numberToPercentage( number, { precision: 0 } );

export {
  capitalizeNames,
  checkForInternet,
  checkIfCameraLaunched,
  checkIfCardShown,
  checkIfFirstLaunch,
  createJwtToken,
  fetchNumberSpeciesSeen,
  getRoute,
  localizeNumber,
  localizePercentage,
  setCameraLaunched,
  setRoute,
  shuffleList,
};

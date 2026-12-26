// The only module that reads or writes device key-value storage. Every key lives here;
// keys and value formats must not change, or settings stored by earlier versions stop loading.
// Device storage runs its calls in order, so a read also sees a write marked void before it.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStorageAdapter } from "@rozenite/storage-plugin";

import { setDeviceLanguageOrFallback } from "./languageHelpers";

const KEYS = {
  accessToken: "access_token",
  autoCapture: "camera",
  badgesEarned: "badgesEarned",
  cameraLaunched: "camera_launched",
  cardShown: "card_shown",
  challengeProgress: "challengeProgress",
  challengesCompleted: "challengesCompleted",
  hasLaunched: "has_launched",
  language: "language",
  postingSuccess: "posting_success",
  route: "route",
  scientificNames: "scientific_names",
  seasonality: "seasonality",
  speciesNearbyLocation: "speciesNearbyLocation",
} as const;

// Lets the dev tools storage plugin inspect device storage
const devToolsStorageAdapter = createAsyncStorageAdapter( { storage: AsyncStorage } );

// Legacy booleans: anything but a missing value or "false" reads as true
const getLegacyBoolean = async ( key: string ): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem( key );
    return value !== null && value !== "false";
  } catch ( _error ) {
    return false;
  }
};

// Read once to seed the user settings realm; the realm is the source of truth after that
const getScientificNames = ( ): Promise<boolean> => getLegacyBoolean( KEYS.scientificNames );
const getAutoCapture = ( ): Promise<boolean> => getLegacyBoolean( KEYS.autoCapture );
const getSeasonality = ( ): Promise<boolean> => getLegacyBoolean( KEYS.seasonality );

const toggleLanguage = ( language: string ): Promise<void> => AsyncStorage.setItem( KEYS.language, language );

const getLanguage = async ( ): Promise<string | null> => {
  try {
    const language = await AsyncStorage.getItem( KEYS.language );
    return language || setDeviceLanguageOrFallback( );
  } catch ( _error ) {
    return null;
  }
};

const clearSpeciesNearbyLocation = async ( ): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem( KEYS.speciesNearbyLocation );
    return true;
  } catch ( _e ) {
    return false;
  }
};

const setAppLaunched = ( ) => {
  void AsyncStorage.setItem( KEYS.hasLaunched, "true" );
};

const checkIfFirstLaunch = async ( ): Promise<boolean> => {
  try {
    const hasLaunched = await AsyncStorage.getItem( KEYS.hasLaunched );
    if ( hasLaunched === null ) {
      setAppLaunched();
      return true;
    }
    return false;
  } catch ( _error ) {
    return false;
  }
};

const setCameraLaunched = ( boolean: boolean ) => {
  void AsyncStorage.setItem( KEYS.cameraLaunched, boolean.toString() );
};

const checkIfCameraLaunched = async ( ): Promise<boolean> => {
  try {
    const cameraLaunched = await AsyncStorage.getItem( KEYS.cameraLaunched );
    if ( cameraLaunched === null || cameraLaunched === "false" ) {
      setCameraLaunched( true );
      return true;
    }
    return false;
  } catch ( _error ) {
    return false;
  }
};

const setCardShown = ( ) => {
  void AsyncStorage.setItem( KEYS.cardShown, "true" );
};

const checkIfCardShown = async ( ): Promise<boolean> => {
  try {
    const hasShown = await AsyncStorage.getItem( KEYS.cardShown );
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
  void AsyncStorage.setItem( KEYS.route, route );
};

const isStoredRoute = ( route: string | null ): route is StoredRoutes => (
  Object.values<string | null>( StoredRoutes ).includes( route )
);

const getRoute = async ( ): Promise<StoredRoutes | null> => {
  try {
    const route = await AsyncStorage.getItem( KEYS.route );
    return isStoredRoute( route ) ? route : null;
  } catch ( _error ) {
    return null;
  }
};

// "none" clears the challenge in progress
const setChallengeProgress = async ( index: number | "none" ): Promise<void> => AsyncStorage.setItem( KEYS.challengeProgress, index.toString() );

const getChallengeProgress = async (): Promise<number | null> => {
  try {
    const index = await AsyncStorage.getItem( KEYS.challengeProgress );
    if ( index !== "none" && index !== null ) {
      return Number( index );
    }
    return null;
  } catch ( error ) {
    console.log( error, "couldn't read the challenge in progress" );
    return null;
  }
};

const setChallengesCompleted = ( challenges: string ): void => {
  void AsyncStorage.setItem( KEYS.challengesCompleted, challenges );
};

// undefined when the count could not be read, so no completed challenge is shown
const getChallengesCompleted = async (): Promise<string | null | undefined> => {
  try {
    const earned = await AsyncStorage.getItem( KEYS.challengesCompleted );
    return earned;
  } catch ( _error ) {
    return undefined;
  }
};

const setBadgesEarned = ( badges: string ): void => {
  void AsyncStorage.setItem( KEYS.badgesEarned, badges );
};

// undefined when the count could not be read, so no new badge is shown
const getBadgesEarned = async (): Promise<string | null | undefined> => {
  try {
    const earned = await AsyncStorage.getItem( KEYS.badgesEarned );
    return earned;
  } catch ( _error ) {
    return undefined;
  }
};

const saveAccessToken = ( token: string ): Promise<void> => AsyncStorage.setItem( KEYS.accessToken, token );

const fetchAccessToken = async ( ): Promise<string | null> => {
  try {
    const token = await AsyncStorage.getItem( KEYS.accessToken );
    return token;
  } catch ( _error ) {
    return "";
  }
};

const removeAccessToken = async ( ): Promise<boolean | void> => {
  try {
    const token = await AsyncStorage.removeItem( KEYS.accessToken );
    return token;
  } catch ( _error ) {
    return false;
  }
};

const savePostingSuccess = ( success: boolean ): void => {
  void AsyncStorage.setItem( KEYS.postingSuccess, success.toString() );
};

const fetchPostingSuccess = async ( ): Promise<string | boolean | null> => {
  try {
    const success = await AsyncStorage.getItem( KEYS.postingSuccess );
    return success;
  } catch ( _error ) {
    return false;
  }
};

// Each monthly app-state log remembers the month it last ran in
const LAST_RUN_MONTH_KEYS = {
  achievements: "lastRunMonth1",
  challenges: "lastRunMonth2",
  observations: "lastRunMonth3",
} as const;

type MonthlyLog = keyof typeof LAST_RUN_MONTH_KEYS;

// Throws when storage fails, so the caller can skip the log
const getLastRunMonth = async ( log: MonthlyLog ): Promise<number | null> => {
  const lastRun = await AsyncStorage.getItem( LAST_RUN_MONTH_KEYS[log] );
  return lastRun === null ? null : parseInt( lastRun, 10 );
};

const saveLastRunMonth = ( log: MonthlyLog, month: number ): Promise<void> => (
  AsyncStorage.setItem( LAST_RUN_MONTH_KEYS[log], month.toString() )
);

export type { MonthlyLog };
export {
  checkIfCameraLaunched,
  checkIfCardShown,
  checkIfFirstLaunch,
  clearSpeciesNearbyLocation,
  devToolsStorageAdapter,
  fetchAccessToken,
  fetchPostingSuccess,
  getAutoCapture,
  getBadgesEarned,
  getChallengeProgress,
  getChallengesCompleted,
  getLanguage,
  getLastRunMonth,
  getRoute,
  getScientificNames,
  getSeasonality,
  removeAccessToken,
  saveAccessToken,
  saveLastRunMonth,
  savePostingSuccess,
  setBadgesEarned,
  setCameraLaunched,
  setChallengeProgress,
  setChallengesCompleted,
  setRoute,
  toggleLanguage,
};

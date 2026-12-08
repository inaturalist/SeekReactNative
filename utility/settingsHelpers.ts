import AsyncStorage from "@react-native-async-storage/async-storage";
import Realm from "realm";

import realmConfig from "../models/index";
import UserSettingsRealm from "../models/UserSettingsRealm";
import { setDeviceLanguageOrFallback } from "./languageHelpers";

const getScientificNames = async ( ): Promise<boolean> => {
  try {
    const scientificNames = await AsyncStorage.getItem( "scientific_names" );
    if ( scientificNames === null || scientificNames === "false" ) {
      return false;
    }
    return true;
  } catch ( _error ) {
    return false;
  }
};

const toggleLanguage = ( language: string ) => {
  AsyncStorage.setItem( "language", language );
};

const getLanguage = async ( ): Promise<string | null> => {
  try {
    const language = await AsyncStorage.getItem( "language" );
    return language || setDeviceLanguageOrFallback( );
  } catch ( _error ) {
    return null;
  }
};

const getAutoCapture = async ( ): Promise<boolean> => {
  try {
    const camera = await AsyncStorage.getItem( "camera" );
    if ( camera === null || camera === "false" ) {
      return false;
    }
    return true;
  } catch ( _error ) {
    return false;
  }
};

const getSeasonality = async ( ): Promise<boolean> => {
  try {
    const seasonality = await AsyncStorage.getItem( "seasonality" );
    if ( seasonality === null || seasonality === "false" ) {
      return false;
    }
    return true;
  } catch ( _error ) {
    return false;
  }
};

const setupUserSettings = async ( ) => {
  const realm = await Realm.open( realmConfig );

  try {
    // still keeping these stored in async storage
    // but they'll only be used once to set up this realm
    const autoCapture = await getAutoCapture( );
    const localSeasonality = await getSeasonality( );
    const scientificNames = await getScientificNames( );

    realm.write( ( ) => {
      if ( realm.objects( UserSettingsRealm ).length > 0 ) {
        // don't overwrite user settings during setup
        return;
      }
      realm.create( UserSettingsRealm, {
        autoCapture,
        localSeasonality,
        scientificNames,
      }, true );
    } );
  } catch ( e ) {
    console.log( e, "couldn't set up User Settings Realm" );
  }
};

const updateUserSetting = async (
  key: "autoCapture" | "localSeasonality" | "scientificNames",
  value: boolean,
): Promise<boolean | undefined> => {
  const realm = await Realm.open( realmConfig );
  const userSettings = realm.objects( UserSettingsRealm );

  try {
    realm.write( ( ) => {
      userSettings[0][key] = value;
    } );
    return value;
  } catch ( e ) {
    console.log( e, "couldn't update User Settings Realm" );
  }
};

const fetchFromAsyncStorage = async ( key: string ): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem( key );
  } catch ( _error ) {
    return "";
  }
};

const deleteFromAsyncStorage = async ( key: string ): Promise<boolean> => {
  try {
    await AsyncStorage.removeItem( key );
    return true;
  } catch ( _e ) {
    return false;
  }
};

export {
  deleteFromAsyncStorage,
  fetchFromAsyncStorage,
  getAutoCapture,
  getLanguage,
  getScientificNames,
  getSeasonality,
  setupUserSettings,
  toggleLanguage,
  updateUserSetting,
};

import Realm from "realm";

import realmConfig from "../models";
import UserSettingsRealm from "../models/UserSettingsRealm";
import { getAutoCapture, getScientificNames, getSeasonality } from "../utility/deviceSettings";

interface UserSettings {
  autoCapture: boolean;
  localSeasonality: boolean;
  scientificNames: boolean;
  appVersion: string;
}

// null before the settings are first set up
const userSettings = async ( ): Promise<UserSettings | null> => {
  const realm = await Realm.open( realmConfig );
  const settings = realm.objects( UserSettingsRealm )[0];
  if ( !settings ) { return null; }
  const { autoCapture, localSeasonality, scientificNames, appVersion } = settings;
  return { autoCapture, localSeasonality, scientificNames, appVersion };
};

// copies the settings once from device storage; never overwrites settings already set up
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

// the value written, or undefined when the write failed
const updateUserSetting = async (
  key: "autoCapture" | "localSeasonality" | "scientificNames",
  value: boolean,
): Promise<boolean | undefined> => {
  const realm = await Realm.open( realmConfig );
  const settings = realm.objects( UserSettingsRealm );

  try {
    realm.write( ( ) => {
      settings[0][key] = value;
    } );
    return value;
  } catch ( e ) {
    console.log( e, "couldn't update User Settings Realm" );
  }
};

export type { UserSettings };
export {
  setupUserSettings,
  updateUserSetting,
  userSettings,
};

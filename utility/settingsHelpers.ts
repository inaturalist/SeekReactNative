import Realm from "realm";

import realmConfig from "../models/index";
import UserSettingsRealm from "../models/UserSettingsRealm";
import { getAutoCapture, getScientificNames, getSeasonality } from "./deviceSettings";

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

export {
  setupUserSettings,
  updateUserSetting,
};

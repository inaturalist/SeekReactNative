import Realm from "realm";

import realmConfig from "../models";
import UserSettingsRealm from "../models/UserSettingsRealm";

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

export type { UserSettings };
export { userSettings };

import { getVersion } from "react-native-device-info";
import Realm from "realm";

import i18n from "../i18n";
import type { CommonNameRow } from "../utility/commonNames";
import commonNames from "../utility/commonNames";
import { capitalizeNames } from "../utility/helpers";
import { localeNoHyphens, setDisplayLanguage } from "../utility/languageHelpers";
import type { TaxonId } from "../utility/taxonId";
import realmConfig from "./models";
import CommonNamesRealm from "./models/CommonNamesRealm";
import UserSettingsRealm from "./models/UserSettingsRealm";

const getTaxonCommonName = ( taxonID?: TaxonId ) => (
  new Promise<string | null>( ( resolve, reject ) => {
    if ( !taxonID ) { return; }
    Realm.open( realmConfig ).then( ( realm ) => {
      // need this because realm isn't guaranteed to only contain
      // one locale; we could solve this by deleting the realm database each time
      // the app loads or including this searchLocale parameter
      const searchLocale = localeNoHyphens( ( i18n.locale ) );
      // look up common names for predicted taxon in the current locale
      const commonNamesRealm = realm.objects( CommonNamesRealm )
        .filtered( "taxon_id == $0 and locale == $1", taxonID, searchLocale );
      resolve( commonNamesRealm.length > 0 ? capitalizeNames( commonNamesRealm[0].name ) ?? null : null );
    } ).catch( ( err: Error ) => {
      console.log( "[DEBUG] Failed to open realm, error: ", err );
      reject( );
    } );
  } )
);

const addCommonNamesFromFile = ( realm: Realm, commonNamesDict: CommonNameRow[], seekLocale: string ) => {
  commonNamesDict.forEach( ( commonNameRow ) => {
    if ( commonNameRow.l === seekLocale ) {
      // only create realm objects if language matches current locale
      realm.create( CommonNamesRealm, {
        taxon_id: commonNameRow.i,
        locale: commonNameRow.l,
        name: commonNameRow.n,
      }, true );
    }
  } );
};

const setupCommonNames = ( preferredLanguage: string ) => {
  Realm.open( realmConfig )
    .then( ( realm ) => {
      realm.write( () => {
        const locale = setDisplayLanguage( preferredLanguage );
        // need to remove hyphens for pt-BR, es-MX, zh-CN, zh-TW
        const seekLocale = localeNoHyphens( locale );
        const realmLocale = realm.objects( CommonNamesRealm ).filtered( "locale == $0", seekLocale );

        const userSettings = realm.objects( UserSettingsRealm )[0];
        const prevAppVersion = userSettings?.appVersion;
        const currentAppVersion = getVersion( );

        // only reload common names when the app version changes or when the
        // user's desired locale changes, not on each app launch
        if ( prevAppVersion === currentAppVersion && realmLocale.length > 0 ) {
          return;
        } else {
          userSettings.appVersion = currentAppVersion;
        }

        // otherwise, delete all existing common names from Realm and update with preferred language
        realm.delete( realm.objects( CommonNamesRealm ) );
        // load names from each file. React-native requires need to be strings
        // so each file is listed here instead of some kind of loop
        Object.keys( commonNames ).forEach( ( key ) => {
          const commonNamesArray = commonNames[key];
          addCommonNamesFromFile( realm, commonNamesArray, seekLocale );
        } );
      } );
    } ).catch( ( err: Error ) => {
      console.log( "[DEBUG] Failed to setup common names: ", err );
    } );
};

export {
  getTaxonCommonName,
  setupCommonNames,
};

import * as React from "react";
import { AppState } from "react-native";

import { setupCommonNames } from "../../localCollection/commonNames";
import { getLanguage } from "../../utility/deviceSettings";
import { handleLocalizationChange, loadUserLanguagePreference } from "../../utility/languageHelpers";

const LanguageContext = React.createContext<
  {
    toggleLanguagePreference: () => void;
    preferredLanguage: string | null;
  } | undefined
>( undefined );

const LanguageProvider = ( { children }: React.PropsWithChildren ) => {
  const [preferredLanguage, setLanguage] = React.useState<string | null>( null );

  const getLanguagePreference = ( ) => getLanguage( ).then( setLanguage );
  const toggleLanguagePreference = ( ) => getLanguagePreference( );

  const handleAppStateChange = React.useCallback( () => {
    if ( preferredLanguage === "device" ) {
      handleLocalizationChange();
    }
  }, [preferredLanguage] );

  React.useEffect( ( ) => {
    // wait until check for stored language is completed
    if ( !preferredLanguage ) { return; }
    // do not wait for commonNames setup to complete. It could take a while to
    // add all names to Realm and we don't want to hold up the UI as names
    // are not needed immediately
    const timer = setTimeout( ( ) => setupCommonNames( preferredLanguage ), 5000 );
    loadUserLanguagePreference( preferredLanguage );
    return ( ) => clearTimeout( timer );
  }, [preferredLanguage] );

  React.useEffect( ( ) => {
    getLanguagePreference( );
    const listener = AppState.addEventListener( "change", handleAppStateChange );

		return () => listener.remove();
  }, [handleAppStateChange] );

  const value = {
    toggleLanguagePreference,
    preferredLanguage,
  };
  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
};

function useLanguage() {
  const context = React.useContext( LanguageContext );
  if ( context === undefined ) {
    throw new Error( "useLanguage must be used within a LanguageProvider" );
  }
  return context;
}

export {
  LanguageContext,
  LanguageProvider,
  useLanguage,
};

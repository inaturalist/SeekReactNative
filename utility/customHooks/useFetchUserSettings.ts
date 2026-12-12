import { useEffect, useState } from "react";

import type { UserSettings } from "../../localCollection/userSettings";
import { userSettings } from "../../localCollection/userSettings";

const useFetchUserSettings = ( ) => {
  const [settings, setSettings] = useState<Partial<UserSettings>>( { } );

  useEffect( ( ) => {
    let isCurrent = true;

    const fetchUserSettings = async ( ) => {
      const saved = await userSettings( );
      if ( isCurrent && saved ) {
        setSettings( saved );
      }
    };

    fetchUserSettings( );
    return ( ) => {
      isCurrent = false;
    };
  }, [] );

  return settings;
};

export { useFetchUserSettings };

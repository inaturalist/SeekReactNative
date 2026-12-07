import { useEffect, useState } from "react";

import realmConfig from "../../models";
import ObservationRealm from "../../models/ObservationRealm";

const useSeenTaxa = ( id: number | undefined ) => {
  const [seenTaxa, setSeenTaxa] = useState<ObservationRealm | null>( null );

  useEffect( () => {
    setSeenTaxa( null );
    if ( id === undefined ) {
      return;
    }
    let isCurrent = true;

    Realm.open( realmConfig ).then( ( realm ) => {
      const observations = realm.objects( ObservationRealm );
      const seen = observations.filtered( `taxon.id == ${id}` )[0];

      // seen is undefined when filtered realm is empty
      if ( isCurrent && seen !== undefined ) {
        setSeenTaxa( seen );
      }
    } ).catch( ( e ) => console.log( "[DEBUG] Failed to open realm, error: ", e ) );

    return () => {
      isCurrent = false;
    };
  }, [id] );

  return seenTaxa;
};

export { useSeenTaxa };

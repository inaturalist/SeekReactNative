import { useEffect, useState } from "react";

import realmConfig from "../../models";
import ObservationRealm from "../../models/ObservationRealm";

const useSeenTaxa = ( id: number | undefined ) => {
  // keyed by id, so a result for a previous id is never returned
  const [result, setResult] = useState<{ id: number; seen: ObservationRealm | null } | null>( null );

  useEffect( () => {
    if ( id === undefined ) {
      return;
    }
    let isCurrent = true;

    Realm.open( realmConfig ).then( ( realm ) => {
      const observations = realm.objects( ObservationRealm );
      const seen = observations.filtered( `taxon.id == ${id}` )[0];

      // seen is undefined when filtered realm is empty
      if ( isCurrent ) {
        setResult( { id, seen: seen ?? null } );
      }
    } ).catch( ( e ) => console.log( "[DEBUG] Failed to open realm, error: ", e ) );

    return () => {
      isCurrent = false;
    };
  }, [id] );

  return result !== null && result.id === id ? result.seen : null;
};

export { useSeenTaxa };

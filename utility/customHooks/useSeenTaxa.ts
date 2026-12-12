import { useEffect, useState } from "react";

import { observationOfTaxon } from "../../localCollection/observations";
import type { ObservationPOJO } from "../../models/ObservationRealm";

const useSeenTaxa = ( id: number | undefined ) => {
  // keyed by id, so a result for a previous id is never returned
  const [result, setResult] = useState<{ id: number; seen: ObservationPOJO | null } | null>( null );

  useEffect( () => {
    if ( id === undefined ) {
      return;
    }
    let isCurrent = true;

    observationOfTaxon( id ).then( ( seen ) => {
      if ( isCurrent ) {
        setResult( { id, seen } );
      }
    } ).catch( ( e ) => console.log( "[DEBUG] Failed to open realm, error: ", e ) );

    return () => {
      isCurrent = false;
    };
  }, [id] );

  return result !== null && result.id === id ? result.seen : null;
};

export { useSeenTaxa };

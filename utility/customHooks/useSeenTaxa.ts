import { useCallback } from "react";

import { observationOfTaxon } from "../../localCollection/observations";
import type { ObservationPOJO } from "../../localCollection/types";
import type { AsyncResult, LocalCollectionError, SettledResult } from "../../types/asyncResult";
import { settleLocal } from "../asyncResult";
import type { TaxonId } from "../taxonId";
import { useAsyncResult } from "./useAsyncResult";

interface SeenTaxon {
  id: TaxonId;
  seen: SettledResult<ObservationPOJO | null, LocalCollectionError>;
}

// data is null for a taxon the user has not seen
const useSeenTaxa = ( id: TaxonId | undefined ): AsyncResult<ObservationPOJO | null, LocalCollectionError> => {
  const result = useAsyncResult<SeenTaxon, never>( useCallback( ( ) => ( id === undefined
    ? null
    : settleLocal( observationOfTaxon( id ), "seen taxon" )
      .then( ( seen ) => ( { status: "loaded" as const, data: { id, seen } } ) )
  ), [id] ) );

  // a result for a previous id is never returned
  return result.status === "loaded" && result.data.id === id ? result.data.seen : { status: "loading" };
};

export { useSeenTaxa };

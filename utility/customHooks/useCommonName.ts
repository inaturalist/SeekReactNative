import { useCallback } from "react";

import { getTaxonCommonName } from "../../localCollection/commonNames";
import type { AsyncResult, LocalCollectionError } from "../../types/asyncResult";
import { settleLocal } from "../asyncResult";
import { useAsyncResult } from "./useAsyncResult";

// data is undefined for a taxon without a common name
const useCommonName = ( id?: number ): AsyncResult<string | undefined, LocalCollectionError> => useAsyncResult(
  useCallback( ( ) => ( id
    ? settleLocal( getTaxonCommonName( id ).then( ( name ) => name ?? undefined ), "common name" )
    : null
  ), [id] )
);

export { useCommonName };

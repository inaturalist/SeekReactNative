import { useEffect, useState } from "react";

import type { AsyncResult, SettledResult } from "../../types/asyncResult";
import { keepLoaded } from "../asyncResult";

// Runs `load` when it or `reload` changes, so memoize it. It returns null while there is nothing to fetch.
// Data stays until newer data has loaded.
const useAsyncResult = <Data, Failure>(
  load: ( ) => Promise<SettledResult<Data, Failure>> | null,
  reload?: boolean,
): AsyncResult<Data, Failure> => {
  const [result, setResult] = useState<AsyncResult<Data, Failure>>( { status: "loading" } );

  useEffect( ( ) => {
    let isCurrent = true;
    void load( )?.then( ( settled ) => {
      if ( isCurrent ) { setResult( keepLoaded( settled ) ); }
    } );
    return ( ) => {
      isCurrent = false;
    };
  }, [load, reload] );

  return result;
};

export { useAsyncResult };

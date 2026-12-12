import { useEffect, useState } from "react";

import { getTaxonCommonName } from "../../localCollection/commonNames";

const useCommonName = ( id?: number ): string | undefined => {
  const [commonName, setCommonName] = useState<string>( );

  useEffect( () => {
    let isCurrent = true;

    if ( !id ) { return; }

    getTaxonCommonName( id ).then( ( name ) => {
      if ( isCurrent ) {
        setCommonName( name ?? undefined );
      }
    } );

    return () => {
      isCurrent = false;
    };
  }, [id] );

  return commonName;
};

export { useCommonName };

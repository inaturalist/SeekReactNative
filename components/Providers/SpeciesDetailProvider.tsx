import type { PropsWithChildren } from "react";
import React, { useState } from "react";

import type { TaxonId } from "../../utility/taxonId";

const SpeciesDetailContext = React.createContext<
  {
    id: TaxonId | null;
    region: string | null;
    setId: React.Dispatch<React.SetStateAction<TaxonId | null>>;
    setRegion: React.Dispatch<React.SetStateAction<string | null>>;
  } | undefined
>( undefined );

const SpeciesDetailProvider = ( { children }: PropsWithChildren ) => {
  const [id, setId] = useState<TaxonId | null>( null );
  const [region, setRegion] = useState<string | null>( null );

  const value = {
    id,
    region,
    setId,
    setRegion,
  };

  return (
    <SpeciesDetailContext.Provider value={value}>
      {children}
    </SpeciesDetailContext.Provider>
  );
};

function useSpeciesDetail() {
  const context = React.useContext( SpeciesDetailContext );
  if ( context === undefined ) {
    throw new Error( "useSpeciesDetail must be used within a SpeciesDetailProvider" );
  }
  return context;
}

export { SpeciesDetailProvider, useSpeciesDetail };

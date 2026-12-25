import type { PropsWithChildren } from "react";
import React, { useState } from "react";

import type { ApiError, AsyncResult, LocationError } from "../../types/asyncResult";
import type { NearbyTaxon } from "../../types/domain";
import type { MaybeCoordinates } from "../../utility/coordinates";
import { noCoordinates } from "../../utility/coordinates";
import { useLocationName } from "../../utility/customHooks";

// location: the user has to allow it or pick a place; androidAccuracy: location services are off
type SpeciesNearbyFailure = ApiError | { type: "location" | "androidAccuracy" };

type SpeciesNearbyState = MaybeCoordinates & {
  taxaType: string;
  taxa: AsyncResult<NearbyTaxon[], SpeciesNearbyFailure>;
};
type SpeciesNearby = SpeciesNearbyState & {
  location: AsyncResult<string, LocationError>;
};
const SpeciesNearbyContext = React.createContext<
  {
    speciesNearby: SpeciesNearby;
    setSpeciesNearby: React.Dispatch<React.SetStateAction<SpeciesNearbyState>>;
  } | undefined
>( undefined );

const SpeciesNearbyProvider = ( { children }: PropsWithChildren ) => {
  const [speciesNearby, setSpeciesNearby] = useState<SpeciesNearbyState>( {
    ...noCoordinates,
    taxaType: "all",
    taxa: { status: "loading" },
  } );

  const location = useLocationName( speciesNearby.latitude, speciesNearby.longitude );

  const value = {
    speciesNearby: {
      ...speciesNearby,
      location,
    },
    setSpeciesNearby,
  };

  return (
    <SpeciesNearbyContext.Provider value={value}>
      {children}
    </SpeciesNearbyContext.Provider>
  );
};

function useSpeciesNearby() {
  const context = React.useContext( SpeciesNearbyContext );
  if ( context === undefined ) {
    throw new Error( "useSpeciesNearby must be used within a SpeciesNearbyProvider" );
  }
  return context;
}

export type { SpeciesNearbyFailure };
export { SpeciesNearbyProvider, useSpeciesNearby };

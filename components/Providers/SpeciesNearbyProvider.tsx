import { useNetInfo } from "@react-native-community/netinfo";
import type { PropsWithChildren} from "react";
import React, { useState } from "react";

import { useLocationName } from "../../utility/customHooks";

// a taxon from the EnvConfig.apiURL/taxa/nearby query
export interface NearbyTaxon {
  id: number;
  name: string;
  iconic_taxon_id: number;
  default_photo: {
    medium_url: string;
    license_code: string;
  };
  taxonPhotos: {
    photo: {
      medium_url: string;
      license_code: string;
    };
  }[];
  taxon_photos: {
    photo: {
      medium_url: string;
      license_code: string;
    };
  }[];
}

interface SpeciesNearbyState {
  latitude: number | null;
  longitude: number | null;
  taxaType: string;
  // Result of query to: EnvConfig.apiURL/taxa/nearby
  taxa: NearbyTaxon[];
  isConnected: boolean | null;
}
interface SpeciesNearby extends SpeciesNearbyState {
  location: string | null;
}
const SpeciesNearbyContext = React.createContext<
  {
    speciesNearby: SpeciesNearby;
    setSpeciesNearby: React.Dispatch<React.SetStateAction<SpeciesNearbyState>>;
  } | undefined
>( undefined );

const SpeciesNearbyProvider = ( { children }: PropsWithChildren ) => {
  const netInfo = useNetInfo( );
  const { isConnected } = netInfo;
  const [speciesNearby, setSpeciesNearby] = useState<SpeciesNearbyState>( {
    latitude: null,
    longitude: null,
    taxaType: "all",
    taxa: [],
    isConnected,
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

export { SpeciesNearbyProvider, useSpeciesNearby };

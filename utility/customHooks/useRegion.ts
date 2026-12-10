import { useState } from "react";
import type { Region } from "react-native-maps";

// Empty until a seen observation or the user location provides coordinates
export type MaybeRegion = Region | { latitude?: undefined; longitude?: undefined };

const createRegion = ( region: { latitude: number; longitude: number } ) => {
  const latitudeDelta = 0.2;
  const longitudeDelta = 0.2;

  return {
    latitude: region.latitude,
    longitude: region.longitude,
    latitudeDelta,
    longitudeDelta,
  };
};

interface Coords {
  latitude?: number | null;
  longitude?: number | null;
}

// A missing coordinate is stored as null, and 0 is a valid coordinate, so check by type
const hasCoords = ( c: Coords | null ): c is { latitude: number; longitude: number } =>
  !!c && typeof c.latitude === "number" && typeof c.longitude === "number";

// the seen observation's location wins; the user location is only used when nothing is seen
const initialRegion = ( coords: Coords | null, seenTaxa: Coords | null ): MaybeRegion => {
  if ( hasCoords( seenTaxa ) ) { return createRegion( seenTaxa ); }
  if ( !seenTaxa && hasCoords( coords ) ) { return createRegion( coords ); }
  return {};
};

const useRegion = (
  coords: Coords | null,
  seenTaxa: Coords | null
) => {
  const [region, setRegion] = useState<MaybeRegion>( ( ) => initialRegion( coords, seenTaxa ) );
  const [prevInputs, setPrevInputs] = useState( { coords, seenTaxa } );

  // update while rendering when an input changes; the region is kept when neither input has a location
  if ( prevInputs.coords !== coords || prevInputs.seenTaxa !== seenTaxa ) {
    const seenTaxaChanged = prevInputs.seenTaxa !== seenTaxa;
    setPrevInputs( { coords, seenTaxa } );
    if ( seenTaxaChanged && hasCoords( seenTaxa ) ) {
      setRegion( createRegion( seenTaxa ) );
    } else if ( !seenTaxa && hasCoords( coords ) ) {
      setRegion( createRegion( coords ) );
    }
  }

  return region;
};

export { useRegion };

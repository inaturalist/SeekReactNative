import { useEffect, useState } from "react";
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

const useRegion = (
  coords: Coords | null,
  seenTaxa: Coords | null
) => {
  const [region, setRegion] = useState<MaybeRegion>( {} );

  const setNewRegion = ( newRegion: { latitude: number; longitude: number } ) =>
    setRegion( createRegion( newRegion ) );

  // A missing coordinate is stored as null, and 0 is a valid coordinate, so check by type
  useEffect( () => {
    // if user has seen observation, fetch data based on obs location
    if ( seenTaxa && typeof seenTaxa.latitude === "number" && typeof seenTaxa.longitude === "number" ) {
      setNewRegion( { latitude: seenTaxa.latitude, longitude: seenTaxa.longitude } );
    }
  }, [seenTaxa] );

  useEffect( () => {
      // otherwise, fetch data based on user location
    if ( !seenTaxa && coords && typeof coords.latitude === "number" && typeof coords.longitude === "number" ) {
      setNewRegion( { latitude: coords.latitude, longitude: coords.longitude } );
    }
  }, [coords, seenTaxa] );

  return region;
};

export { useRegion };

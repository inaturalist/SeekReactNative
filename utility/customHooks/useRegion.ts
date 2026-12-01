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
  latitude?: number;
  longitude?: number;
}

const useRegion = (
  coords: Coords | null,
  seenTaxa: Coords | null
) => {
  const [region, setRegion] = useState<MaybeRegion>( {} );

  const setNewRegion = ( newRegion: { latitude: number; longitude: number } ) =>
    setRegion( createRegion( newRegion ) );

  // A missing coordinate is stored as null, so latitude is checked for truthiness;
  // longitude 0 is valid, so it is checked by type
  useEffect( () => {
    // if user has seen observation, fetch data based on obs location
    if ( seenTaxa && seenTaxa.latitude && typeof seenTaxa.longitude === "number" ) {
      setNewRegion( { latitude: seenTaxa.latitude, longitude: seenTaxa.longitude } );
    }
  }, [seenTaxa] );

  useEffect( () => {
      // otherwise, fetch data based on user location
    if ( !seenTaxa && coords && coords.latitude && typeof coords.longitude === "number" ) {
      setNewRegion( { latitude: coords.latitude, longitude: coords.longitude } );
    }
  }, [coords, seenTaxa] );

  return region;
};

export { useRegion };

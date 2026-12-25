import { useState } from "react";
import type { Region } from "react-native-maps";

import type { Coordinates, MaybeCoordinates } from "../coordinates";
import { noCoordinates } from "../coordinates";

// Without coordinates until a seen observation or the user location provides them
export type MaybeRegion = ( Region & Coordinates ) | Exclude<MaybeCoordinates, Coordinates>;

const createRegion = ( { latitude, longitude }: Coordinates ): MaybeRegion => ( {
  latitude,
  longitude,
  latitudeDelta: 0.2,
  longitudeDelta: 0.2,
} );

// the seen observation's location wins; the user location is only used when nothing is seen
const initialRegion = ( coords: MaybeCoordinates | null, seenTaxa: MaybeCoordinates | null ): MaybeRegion => {
  const place = seenTaxa ?? coords;
  return place && place.latitude !== null ? createRegion( place ) : noCoordinates;
};

const useRegion = (
  coords: MaybeCoordinates | null,
  seenTaxa: MaybeCoordinates | null
) => {
  const [region, setRegion] = useState<MaybeRegion>( ( ) => initialRegion( coords, seenTaxa ) );
  const [prevInputs, setPrevInputs] = useState( { coords, seenTaxa } );

  // update while rendering when an input changes; the region is kept when neither input has a location
  if ( prevInputs.coords !== coords || prevInputs.seenTaxa !== seenTaxa ) {
    const seenTaxaChanged = prevInputs.seenTaxa !== seenTaxa;
    setPrevInputs( { coords, seenTaxa } );
    if ( seenTaxaChanged && seenTaxa && seenTaxa.latitude !== null ) {
      setRegion( createRegion( seenTaxa ) );
    } else if ( !seenTaxa && coords && coords.latitude !== null ) {
      setRegion( createRegion( coords ) );
    }
  }

  return region;
};

export { useRegion };

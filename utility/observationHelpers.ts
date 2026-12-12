import type { ObservationPOJO } from "../models/ObservationRealm";

const sortNewestToOldest = ( observations: { data: unknown[] }[] ) => {
  observations.sort( ( a, b ) => {
    if ( a.data.length > b.data.length ) {
      return -1;
    }
    return 1;
  } );
};

// species arrive newest first, as the local collection returns them
const createSectionList = (
  species: ObservationPOJO[],
  hideSections: boolean
): { id: number; data: ObservationPOJO[] }[] => {
  const obs: { id: number; data: ObservationPOJO[] }[] = [];

  const taxaList = [47126, 20978, 47170, 47178, 26036, 47119, 3, 47158, 47115, 40151];

  taxaList.forEach( ( id ) => {
    const data = species.filter( ( { taxon } ) => taxon?.iconicTaxonId === id );

    if ( hideSections ) {
      if ( data.length > 0 ) {
        obs.push( { id, data } );
      }
    } else {
      obs.push( { id, data } );
    }
  } );

  sortNewestToOldest( obs );

  const otherData = species.filter( ( { taxon } ) => [1, 47686, 48222].includes( taxon?.iconicTaxonId ?? 0 ) );
  // added protozoans here because they weren't saving with iconicTaxonId == 1 on iOS

  if ( hideSections ) {
    if ( otherData.length > 0 ) {
      obs.push( { id: 1, data: otherData } );
    }
  } else {
    obs.push( { id: 1, data: otherData } );
  }

  return obs;
};

type LocatedObservation = ObservationPOJO & { latitude: number; longitude: number };

const hasLocation = ( observation: ObservationPOJO ): observation is LocatedObservation =>
  !!observation.latitude && !!observation.longitude;

export {
  createSectionList,
  hasLocation,
};

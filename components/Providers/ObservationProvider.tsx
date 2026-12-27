import type { PropsWithChildren } from "react";
import React, { useCallback, useState } from "react";

import { fetchTaxon } from "../../api/taxa";
import { addToCollection, observationOfTaxon } from "../../localCollection/observations";
import type { Observation, ObservationImage, Prediction } from "../../types/domain";
import { loadedOr, settleLocal } from "../../utility/asyncResult";
import { hasLocation } from "../../utility/coordinates";
import { formatShortMonthDayYear } from "../../utility/dateHelpers";
import { iconicTaxaIds } from "../../utility/dictionaries/taxonomyDicts";
import { createLocationAlert } from "../../utility/locationHelpers";
import type { TaxonId } from "../../utility/taxonId";
import { parseTaxonId } from "../../utility/taxonId";

const ObservationContext = React.createContext<
  {
    observation: Observation | null;
    setObservation: React.Dispatch<React.SetStateAction<Observation | null>>;
    startObservationWithImage: ( _image: ObservationImage, _callback: () => void ) => void;
  } | undefined
>( undefined );

const ObservationProvider = ( { children }: PropsWithChildren ) => {
  const [observation, setObservation] = useState<Observation | null>( null );

  const threshold = 70;

  const checkForSpecies = ( predictions: Prediction[] ) => predictions.find( leaf => leaf.rank_level === 10 && leaf.combined_score > threshold ) || null;

  const checkForAncestor = ( predictions: Prediction[] ) => {
    const reversePredictions = predictions.sort( ( a, b ) => a.rank_level - b.rank_level );
    const ancestor = reversePredictions.find( leaf => leaf.combined_score > threshold );

    if ( ancestor && ancestor.rank_level !== 100 ) {
      return ancestor;
    }
    return null;
  };

  const checkForIconicTaxonId = ( ancestorIds: number[] ) => {
    const iconicTaxonId = iconicTaxaIds.filter( ( _v ) => ancestorIds.indexOf( _v ) !== -1 );
    return iconicTaxonId[0] || 1;
  };

  const fetchPhoto = useCallback( async ( id: TaxonId ): Promise<string | undefined | null> => {
    // probably should break this into a helper function to use in other places
    // like species nearby fetches for better offline experience
    const fetchWithTimeout = ( timeout: number ) => Promise.race( [
      fetchTaxon( id ),
      new Promise<never>( ( _, reject ) =>
          setTimeout( ( ) => reject( new Error( "timeout" ) ), timeout )
        ),
    ] );

    try {
      // this will hopefully stop Seek from stalling when a user has spotty cell service;
      // if the fetch doesn't resolve in a certain number of milliseconds, no
      // default photo will be shown

      // not sure how long we really want to wait for this
      // started with 500 which was apparently too slow, now 5 seconds
      const { results } = await fetchWithTimeout( 5000 );
      const taxa = results[0];
      return taxa.default_photo?.medium_url;
    } catch ( _e ) {
      return null;
    }
  }, [] );

  const handleSpecies = async ( image: ObservationImage, param: Prediction, id: TaxonId ) => {
    const { errorCode } = image;
    const species = Object.assign( { }, param );

    const createSpecies = ( photo: string | null | undefined, isSeen: boolean, seenDate: string | null ) => {
      return {
        taxaId: id,
        speciesSeenImage: photo,
        scientificName: species.name,
        isSeen,
        seenDate,
      };
    };

    const createObservationForRealm = () => {
      return {
        taxon: {
          id,
          name: species.name,
          iconic_taxon_id: checkForIconicTaxonId( species.ancestor_ids ),
          ancestor_ids: species.ancestor_ids,
        },
      };
    };

    const seen = loadedOr( await settleLocal( observationOfTaxon( id ), "seen species" ), null );
    const seenDate = seen?.date ? formatShortMonthDayYear( seen.date ) : null;
    console.log( "seenDate:", seenDate );
    const mediumPhoto = await fetchPhoto( id );
    console.log( "fetchPhoto result:", mediumPhoto );

    if ( !seen ) {
      const newObs = createObservationForRealm( );
      await addToCollection( newObs, image );
      console.log( "addToCollection resolved" );

      // also added to online server results
      if ( !hasLocation( image ) && errorCode !== 0 ) {
        createLocationAlert( errorCode );
      }
    }
    const taxon = createSpecies( mediumPhoto, seen !== null, seenDate );
    return taxon;
  };

  const handleAncestor = useCallback( async ( ancestor: Prediction, id: TaxonId ) => {
    const photo = await fetchPhoto( id );
    console.log( "fetchPhoto result:", photo );

    return {
      taxaId: id,
      speciesSeenImage: photo,
      scientificName: ancestor.name,
      rank: ancestor.rank_level,
    };
  }, [fetchPhoto] );

  const startObservationWithImage = async ( image: ObservationImage, positiveCallback?: () => void ) => {
    console.log( "Adding image to observation", image );
    if ( !image || !image.predictions ) {
      console.warn( "No predictions found in image" );
      return;
    }

    const { predictions } = image;
    const species = checkForSpecies( predictions );
    console.log( "checkForSpecies result:", species );
    const ancestor = checkForAncestor( predictions );
    console.log( "checkForAncestor result:", ancestor );
    // null leaves the photo unidentified
    const match = species ?? ancestor;
    const id = match && loadedOr( parseTaxonId( Number( match.taxon_id ), "the vision model" ), null );
    let taxon;
    if ( species && id !== null ) {
      taxon = await handleSpecies( image, species, id );
      console.log( "handleSpecies result:", taxon );
    } else if ( ancestor && id !== null ) {
      taxon = await handleAncestor( ancestor, id );
      console.log( "handleAncestor result:", taxon );
    }
    setObservation( { image, taxon } );

    // At this point we were successful in adding the image and processing the predictions
    // call the positiveCallback if it exists
    if ( positiveCallback ) {
      positiveCallback( );
    }
  };

  const value = {
    observation,
    setObservation,
    startObservationWithImage,
  };
  return (
    <ObservationContext.Provider value={value}>{children}</ObservationContext.Provider>
  );
};

function useObservation() {
  const context = React.useContext( ObservationContext );
  if ( context === undefined ) {
    throw new Error( "useObservation must be used within a ObservationProvider" );
  }
  return context;
}

export { ObservationProvider, useObservation };

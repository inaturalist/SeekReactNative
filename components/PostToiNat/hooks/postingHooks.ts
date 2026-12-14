import { useEffect, useRef, useState } from "react";

import { autocompleteTaxa } from "../../../api/taxa";
import i18n from "../../../i18n";
import { capitalizeNames } from "../../../utility/helpers";
import type { Coords } from "../../../utility/locationHelpers";
import { fetchUserLocation } from "../../../utility/locationHelpers";
import type { Suggestion } from "../types";

const useSearchSpecies = ( speciesName: string | null ) => {
  const [suggestions, setSuggestions] = useState<Suggestion[]>( [] );

  useEffect( ( ) => {
    const searchForSpecies = ( ) => {
      if ( !speciesName ) { return; }
      const params = {
        q: speciesName,
        per_page: 5,
        is_active: true,
        locale: i18n.locale,
      };

      autocompleteTaxa( params ).then( ( { results } ) => {
        if ( results.length === 0 ) { return; }

        const newSuggestions: Suggestion[] = results.map( ( s ) => {
          return {
            image:
              s.defaultPhoto && s.defaultPhoto.medium_url
                ? s.defaultPhoto.medium_url
                : null,
            commonName: s.preferred_common_name
              && capitalizeNames( s.preferred_common_name ),
            scientificName: s.name,
            id: s.id,
            iconicTaxonId: s.iconic_taxon_id,
          };
        } );

        setSuggestions( newSuggestions );
      } ).catch( ( err: Error ) => console.log( err, "couldn't find species" ) );
    };

    searchForSpecies( );
  }, [speciesName] );

  return suggestions;
};

const useFetchUserLocation = ( ) => {
  const [userCoords, setUserCoords] = useState<Coords | null>( null );
  const fetchStarted = useRef( false );

  useEffect( ( ) => {
    if ( !userCoords && !fetchStarted.current ) {
      fetchStarted.current = true;
      fetchUserLocation( true ).then( ( coords ) => {
        setUserCoords( coords );
      } ).catch( ( err ) => {
        if ( err ) {
          fetchUserLocation( false ).then( ( coords ) => {
            setUserCoords( coords );
          } ).catch( ( ) => console.log( "couldn't fetch user coords" ) );
        }
      } );
    }
  }, [userCoords] );

  return userCoords;
};

export {
  useFetchUserLocation,
  useSearchSpecies,
};

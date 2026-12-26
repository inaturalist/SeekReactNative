import { useEffect, useState } from "react";

import { autocompleteTaxa } from "../../../api/taxa";
import i18n from "../../../i18n";
import type { ApiError, AsyncResult, LocationError } from "../../../types/asyncResult";
import { keepLoaded, settleApi, settleLocation } from "../../../utility/asyncResult";
import { useAsyncResult } from "../../../utility/customHooks/useAsyncResult";
import { capitalizeNames } from "../../../utility/helpers";
import type { Coords } from "../../../utility/locationHelpers";
import { fetchUserLocation } from "../../../utility/locationHelpers";
import type { Suggestion } from "../types";

const useSearchSpecies = ( speciesName: string | null ): AsyncResult<Suggestion[], ApiError> => {
  const [suggestions, setSuggestions] = useState<AsyncResult<Suggestion[], ApiError>>( { status: "loading" } );

  useEffect( ( ) => {
    const searchForSpecies = ( ) => {
      if ( !speciesName ) { return; }
      const params = {
        q: speciesName,
        per_page: 5,
        is_active: true,
        locale: i18n.locale,
      };

      void settleApi( autocompleteTaxa( params ), "species" ).then( ( response ) => {
        if ( response.status === "failed" ) {
          setSuggestions( keepLoaded<Suggestion[], ApiError>( response ) );
          return;
        }
        const { results } = response.data;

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

        // a name nothing matches yet keeps the last suggestions
        setSuggestions( ( previous ) => ( newSuggestions.length === 0 && previous.status === "loaded"
          ? previous
          : { status: "loaded", data: newSuggestions } ) );
      } );
    };

    searchForSpecies( );
  }, [speciesName] );

  return suggestions;
};

// GPS first, then the less accurate location from the network
const loadUserLocation = ( ) => settleLocation(
  fetchUserLocation( true ).catch( ( ) => fetchUserLocation( false ) ), "user coords"
);

const useFetchUserLocation = ( ): AsyncResult<Coords, LocationError> => useAsyncResult( loadUserLocation );

export {
  useFetchUserLocation,
  useSearchSpecies,
};

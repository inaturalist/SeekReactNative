import { useCallback } from "react";

import { fetchTaxon } from "../../../api/taxa";
import i18n from "../../../i18n";
import type { ApiError, AsyncResult } from "../../../types/asyncResult";
import { withRateLimitRetry } from "../../../utility/apiRetry";
import { settleApi } from "../../../utility/asyncResult";
import { useAsyncResult } from "../../../utility/customHooks/useAsyncResult";

interface Taxon {
  rank: string;
  name: string;
  preferred_common_name?: string | void | null;
}

interface Photo {
  attribution: string;
  license_code: string | null;
  medium_url: string;
}

const createTaxonomyList = ( ancestors: Taxon[], scientificName: string ) => {
  const taxonomyList: Taxon[] = [];
  const ranks = ["kingdom", "phylum", "class", "order", "family", "genus"];
  ancestors.forEach( ( ancestor ) => {
    if ( ranks.includes( ancestor.rank ) ) {
      taxonomyList.push( ancestor );
    }
  } );

  taxonomyList.push( {
    rank: "species",
    name: scientificName,
  } );

  return taxonomyList;
};

interface TaxonDetails {
  taxon: {
    id: number;
    scientificName: string;
    iconicTaxonId: number | null;
  };
  photos: Photo[];
  details: {
    wikiUrl: string | null;
    about: string | null;
    timesSeen: number;
    ancestors: Taxon[];
    stats: {
      endangered: boolean;
    };
  };
}

const fetchTaxonDetails = async ( id: number ): Promise<TaxonDetails> => {
  const response = await withRateLimitRetry( ( ) => fetchTaxon( id, { locale: i18n.locale } ) );
  const taxa = response.results[0];
  const scientificName = taxa.name;
  const conservationStatus = taxa.taxon_photos[0]?.taxon.conservation_status;

  const taxonPhotos = taxa.taxon_photos
    .map( ( p ) => p.photo )
    .filter( ( p ) => p.medium_url );

  return {
    taxon: {
      id: taxa.id,
      scientificName,
      iconicTaxonId: taxa.iconic_taxon_id,
    },
    photos: taxonPhotos,
    details: {
      wikiUrl: taxa.wikipedia_url,
      about: taxa.wikipedia_summary && taxa.wikipedia_summary,
      timesSeen: taxa.observations_count,
      ancestors: createTaxonomyList( taxa.ancestors, scientificName ),
      stats: {
        endangered: ( conservationStatus && conservationStatus.status_name === "endangered" ) || false,
      },
    },
  };
};

// after the id changes, the previous taxon's details stay until the new ones have loaded
const useTaxonDetails = ( id: number ): AsyncResult<TaxonDetails, ApiError> => useAsyncResult(
  useCallback( ( ) => settleApi( fetchTaxonDetails( id ), "taxon details" ), [id] )
);

export type { Photo, Taxon, TaxonDetails };
export {
  useTaxonDetails,
};

import { useEffect, useState } from "react";
import Realm from "realm";

import { fetchTaxon } from "../../../api/taxa";
import i18n from "../../../i18n";
import realmConfig from "../../../models";
import ObservationRealm from "../../../models/ObservationRealm";
import { withRateLimitRetry } from "../../../utility/apiRetry";

const useSpeciesSeen = ( id: number ) => {
  const [seenTaxa, setSeenTaxa] = useState<ObservationRealm | undefined>( );

  useEffect( ( ) => {
    const fetchSpeciesSeen = async ( ) => {
      if ( id === null ) { return; }
      const realm = await Realm.open( realmConfig );
      const observations = realm.objects( ObservationRealm );
      const seen = observations.filtered( `taxon.id == ${id}` )[0];

      if ( seen ) {
        setSeenTaxa( seen );
      }
    };

    fetchSpeciesSeen( );
  }, [id] );

  return seenTaxa;
};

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

const useTaxonDetails = ( id: number ) => {
  const [taxonDetails, setTaxonDetails] = useState<TaxonDetails | null>( null );

  useEffect( ( ) => {
    let isActive = true;

    const fetchTaxonDetails = async ( ) => {
      const localeParams = { locale: i18n.locale };

      try {
        const response = await withRateLimitRetry( ( ) => fetchTaxon( id, localeParams ) );
        if ( !isActive ) { return; }
        const taxa = response.results[0];
        const scientificName = taxa.name;
        const conservationStatus = taxa.taxon_photos[0]?.taxon.conservation_status;

        const taxonPhotos = taxa.taxon_photos
          .map( ( p ) => p.photo )
          .filter( ( p ) => p.medium_url );

        setTaxonDetails( {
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
        } );
      } catch ( e ) {
        console.log( e, "couldn't fetch taxon details" );
      }
    };
    fetchTaxonDetails( );

    return ( ) => {
      isActive = false;
    };
  }, [id] );

  return taxonDetails;
};

export type { Photo, Taxon, TaxonDetails };
export {
  useSpeciesSeen,
  useTaxonDetails,
};

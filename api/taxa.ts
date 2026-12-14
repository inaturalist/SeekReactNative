import inatjs from "inaturalistjs";

import i18n from "../i18n";
import type { NearbyTaxon } from "../types/domain";
import EnvConfig from "../utility/envConfig";
import createUserAgent from "../utility/userAgent";
import type {
  ApiParams,
  ApiResponse,
  ApiTaxaAutocompleteParams,
  ApiTaxaNearbyParams,
  ApiTaxon,
  ApiTaxonDetails,
} from "./types";

const fetchTaxon = (
  id: number,
  params: ApiParams = {},
): Promise<ApiResponse<ApiTaxonDetails>> => inatjs.taxa.fetch( id, params );

const autocompleteTaxa = (
  params: ApiTaxaAutocompleteParams,
): Promise<ApiResponse<ApiTaxon>> => inatjs.taxa.autocomplete( params );

// Rejects on network failure, and with a SyntaxError when the server is down and answers with HTML
const fetchNearbyTaxa = async ( params: ApiTaxaNearbyParams ): Promise<NearbyTaxon[]> => {
  const site = `${EnvConfig.apiURL}/taxa/nearby`;
  const queryString = Object.keys( params ).map( key => `${key}=${params[key as keyof ApiTaxaNearbyParams]}` ).join( "&" );
  const options = { headers: { "User-Agent": createUserAgent( ) } };

  const response = await fetch( `${site}?${queryString}`, options );
  const { results }: { results: { taxon: NearbyTaxon }[] } = await response.json( );
  return results.map( r => r.taxon );
};

interface SpeciesNearbyParams {
  lat: number;
  lng: number;
  // a single id, or a comma-separated list of ids
  taxon_id: number | string | undefined;
  without_taxon_id?: string;
}

// Resolves with "unknown" on any failure
const fetchSpeciesNearby = async ( params: SpeciesNearbyParams ): Promise<string | NearbyTaxon[]> => {
  try {
    return await fetchNearbyTaxa( {
      per_page: 20,
      observed_on: new Date( ),
      seek_exceptions: true,
      locale: i18n.locale,
      ...params,
    } );
  } catch ( _e ) {
    return "unknown";
  }
};

export type { SpeciesNearbyParams };

export {
  autocompleteTaxa,
  fetchNearbyTaxa,
  fetchSpeciesNearby,
  fetchTaxon,
};

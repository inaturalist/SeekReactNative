import inatjs from "inaturalistjs";

import i18n from "../i18n";
import type { ApiError, SettledResult } from "../types/asyncResult";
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

interface SpeciesNearbyParams {
  lat: number;
  lng: number;
  // a single id, or a comma-separated list of ids
  taxon_id?: number | string;
  without_taxon_id?: string;
}

const toApiError = ( e: unknown ): ApiError => {
  // the server answers with HTML while it is down: JSON Parse error: Unrecognized token '<'
  if ( e instanceof SyntaxError ) { return { type: "downtime" }; }
  if ( e instanceof Error && e.message === "Network request failed" ) { return { type: "offline" }; }
  return { type: "unknown" };
};

const fetchSpeciesNearby = async ( params: SpeciesNearbyParams ): Promise<SettledResult<NearbyTaxon[], ApiError>> => {
  const query: ApiTaxaNearbyParams = {
    per_page: 20,
    observed_on: new Date( ),
    seek_exceptions: true,
    locale: i18n.locale,
    ...params,
  };
  const queryString = Object.keys( query ).map( key => `${key}=${query[key as keyof ApiTaxaNearbyParams]}` ).join( "&" );
  const options = { headers: { "User-Agent": createUserAgent( ) } };

  try {
    const response = await fetch( `${EnvConfig.apiURL}/taxa/nearby?${queryString}`, options );
    const { results }: { results: { taxon: NearbyTaxon }[] } = await response.json( );
    return { status: "loaded", data: results.map( r => r.taxon ) };
  } catch ( e ) {
    return { status: "failed", error: toApiError( e ) };
  }
};

export type { SpeciesNearbyParams };

export {
  autocompleteTaxa,
  fetchSpeciesNearby,
  fetchTaxon,
};

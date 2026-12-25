import inatjs from "inaturalistjs";

import i18n from "../i18n";
import type { ApiError, SettledResult } from "../types/asyncResult";
import type { NearbyTaxon } from "../types/domain";
import { toApiError } from "../utility/asyncResult";
import EnvConfig from "../utility/envConfig";
import { parseTaxonIds } from "../utility/taxonId";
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
    const { results }: { results: { taxon: Omit<NearbyTaxon, "id"> & { id: unknown } }[] } = await response.json( );
    return { status: "loaded", data: parseTaxonIds( results.map( ( r ) => r.taxon ), "the iNaturalist API" ) };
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

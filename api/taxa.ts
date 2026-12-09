import inatjs from "inaturalistjs";

import type {
  ApiParams,
  ApiResponse,
  ApiTaxaAutocompleteParams,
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

export { autocompleteTaxa, fetchTaxon };

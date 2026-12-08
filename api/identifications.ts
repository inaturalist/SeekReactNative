import inatjs from "inaturalistjs";

import type { ApiResponse, ApiSimilarSpecies, ApiSimilarSpeciesParams } from "./types";

const fetchSimilarSpecies = (
  params: ApiSimilarSpeciesParams,
): Promise<ApiResponse<ApiSimilarSpecies>> => inatjs.identifications.similar_species( params );

export { fetchSimilarSpecies };

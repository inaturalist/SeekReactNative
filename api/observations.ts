import inatjs from "inaturalistjs";

import type {
  ApiCreatedObservation,
  ApiHistogramResponse,
  ApiObservation,
  ApiObservationsCreateParams,
  ApiObservationsHistogramParams,
  ApiObservationsSearchParams,
  ApiOpts,
  ApiResponse,
  ApiSpeciesCount,
} from "./types";

const searchObservations = (
  params: ApiObservationsSearchParams,
): Promise<ApiResponse<ApiObservation>> => inatjs.observations.search( params );

const fetchSpeciesCounts = (
  params: ApiObservationsSearchParams,
): Promise<ApiResponse<ApiSpeciesCount>> => inatjs.observations.speciesCounts( params );

const fetchObservationsHistogram = (
  params: ApiObservationsHistogramParams,
): Promise<ApiHistogramResponse> => inatjs.observations.histogram( params );

// resolves with the created observations, not a paginated response
const createObservation = (
  params: ApiObservationsCreateParams,
  opts: ApiOpts,
): Promise<ApiCreatedObservation[]> => inatjs.observations.create( params, opts );

export {
  createObservation,
  fetchObservationsHistogram,
  fetchSpeciesCounts,
  searchObservations,
};

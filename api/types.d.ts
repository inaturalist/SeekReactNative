// Shapes of the objects inaturalistjs resolves with. Only fields Seek reads are listed.
// API v1 has no `fields` param; announcements go to the Rails app (writeApiURL) instead.

export interface ApiOpts {
  api_token?: string;
}

export interface ApiParams {
  locale?: string;
  page?: number;
  per_page?: number;
}

export interface ApiResponse<T> {
  page: number;
  per_page: number;
  results: T[];
  total_results: number;
}

// Model types, need to be ordered by reference

export interface ApiAnnouncement {
  body: string;
  dismissible: boolean;
  id: number;
  placement: string;
  start: string;
}

export interface ApiPhoto {
  attribution: string;
  id: number;
  license_code: string | null;
  medium_url: string;
  original_dimensions: {
    height: number;
    width: number;
  } | null;
  url: string;
}

export interface ApiConservationStatus {
  id: number;
  // absent on the taxon itself, present on the taxon of its photos
  status_name?: string;
}

export interface ApiTaxonPhoto {
  photo: ApiPhoto;
  taxon: ApiTaxon;
}

export interface ApiTaxon {
  ancestor_ids: number[];
  conservation_status?: ApiConservationStatus | null;
  default_photo: ApiPhoto | null;
  // added by the inaturalistjs Taxon model when default_photo is present
  defaultPhoto?: ApiPhoto;
  iconic_taxon_id: number | null;
  iconic_taxon_name: string | null;
  id: number;
  is_active: boolean;
  name: string;
  observations_count: number;
  preferred_common_name?: string;
  rank: string;
  rank_level: number;
}

// /taxa/:id adds these to ApiTaxon
export interface ApiTaxonDetails extends ApiTaxon {
  ancestors: ApiTaxon[];
  current_synonymous_taxon_ids: number[] | null;
  taxon_photos: ApiTaxonPhoto[];
  wikipedia_summary: string | null;
  wikipedia_url: string | null;
}

// The taxon on an observation additionally carries establishment flags for the searched place
export interface ApiObservationTaxon extends ApiTaxon {
  endemic?: boolean;
  introduced?: boolean;
  native?: boolean;
  threatened?: boolean;
}

export interface ApiObservation {
  id: number;
  taxon: ApiObservationTaxon | null;
  uuid: string;
}

export interface ApiCreatedObservation {
  id: number;
  uuid: string;
}

export interface ApiUser {
  icon_url: string | null;
  id: number;
  login: string;
  roles: string[];
}

export interface ApiSpeciesCount {
  count: number;
  taxon: ApiTaxon;
}

export interface ApiSimilarSpecies {
  count: number;
  taxon: ApiTaxon;
}

// /observations/histogram resolves with a single object, not a list
export interface ApiHistogramResponse {
  results: {
    month_of_year: Record<number, number>;
  };
}

// Endpoint params

export interface ApiObservationsSearchParams extends ApiParams {
  hrank?: string;
  lat?: number;
  lng?: number;
  lrank?: string;
  oauth_application_id?: number;
  photos?: boolean;
  project_id?: number;
  quality_grade?: string;
  radius?: number;
  taxon_id?: number;
  user_id?: string;
  year?: number;
}

export interface ApiObservationsHistogramParams extends ApiObservationsSearchParams {
  date_field: "observed" | "created";
  interval: "month_of_year" | "week_of_year" | "year" | "month" | "week" | "day" | "hour";
}

export interface ApiTaxaAutocompleteParams extends ApiParams {
  is_active?: boolean;
  q?: string;
}

export interface ApiSimilarSpeciesParams extends ApiParams {
  taxon_id: number;
  without_taxon_id?: number;
}

export interface ApiAnnouncementsSearchParams extends ApiParams {
  // comma-separated attribute names
  fields?: string;
  placement?: string;
}

// /taxa/nearby is a Seek-only endpoint inaturalistjs does not wrap
export interface ApiTaxaNearbyParams {
  lat: number;
  lng: number | null;
  locale: string;
  observed_on: Date;
  per_page: number;
  seek_exceptions: boolean;
  // a single id, or a comma-separated list of ids
  taxon_id?: number | string;
  without_taxon_id?: string;
}

export interface ApiObservationsCreateParams {
  observation: {
    captive_flag: boolean | null;
    description: string | null;
    geoprivacy: string | null;
    latitude: number | null;
    longitude: number | null;
    observed_on_string: string | null;
    owners_identification_from_vision_requested: boolean | null;
    place_guess: string | null;
    positional_accuracy: number | null;
    taxon_id: number | null;
    uuid: string;
  };
}

export interface ApiObservationPhotosCreateParams {
  "observation_photo[observation_id]": number | null;
  "observation_photo[uuid]": string | null;
}

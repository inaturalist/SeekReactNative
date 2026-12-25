// Seek's domain types. Components and utility code both import them from here; utility code never imports components.

import type { MaybeCoordinates } from "../utility/coordinates";
import type { ObservationDate } from "../utility/observationDate";
import type { TaxonId } from "../utility/taxonId";

export interface Prediction {
  name: string;
  taxon_id: number;
  rank_level: number;
  combined_score: number;
  ancestor_ids: number[];
}
export type LocatedImage = MaybeCoordinates & {
  predictions: Prediction[];
  // untruncated coordinates, only set for logged-in users to post to iNat
  preciseCoords?: MaybeCoordinates & { accuracy: number | null };
  uri: string;
  // null when a gallery photo has none
  date: ObservationDate | null;
  // true when the photo was taken with the live camera, not picked from the gallery
  arCamera?: boolean;
};
export type ObservationImage = LocatedImage & {
  // 0 when the device gave a location or the photo is from the gallery
  errorCode: number;
};
// the species or common ancestor the photo was matched to
export interface MatchTaxon {
  taxaId: TaxonId;
  scientificName: string;
  // null when the default photo could not be fetched
  speciesSeenImage: string | null | undefined;
  // only set for a common ancestor match
  rank?: number;
  // the next two are only set for a species match
  isSeen?: boolean;
  // null when the species is new to the user, or the date of its observation is unknown
  seenDate?: string | null;
}
export interface Observation {
  image: ObservationImage;
  // undefined when the photo is unidentified
  taxon?: MatchTaxon;
}

// The observation as the user edits it on the Post screen, before it is queued for upload
export type EditedObservation = MaybeCoordinates & {
  observed_on_string: string | null;
  taxon_id: number | null;
  geoprivacy: string;
  captive_flag: boolean;
  place_guess: string | null;
  positional_accuracy: number | null;
  description: string | null;
  vision: boolean;
};

export interface PostTaxon {
  // null when the match was unidentified, until the user picks a species
  name?: string | null;
  iconicTaxonId?: number | null;
  preferredCommonName?: string | null;
  taxaId?: number | null;
}

// a taxon from the EnvConfig.apiURL/taxa/nearby query
export interface NearbyTaxon {
  id: TaxonId;
  name: string;
  iconic_taxon_id: number;
  default_photo: {
    medium_url: string;
    license_code: string;
  };
  taxonPhotos: {
    photo: {
      medium_url: string;
      license_code: string;
    };
  }[];
  taxon_photos: {
    photo: {
      medium_url: string;
      license_code: string;
    };
  }[];
}

// the user record returned by the iNaturalist API
export interface INatProfile {
  login: string;
  icon_url: string | null;
  roles?: string[];
}

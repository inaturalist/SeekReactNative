// The observation as the user edits it on the Post screen, before it is queued for upload
export interface EditedObservation {
  observed_on_string: string | null;
  taxon_id: number | null;
  geoprivacy: string;
  captive_flag: boolean;
  place_guess: string | null;
  latitude: number | null;
  longitude: number | null;
  positional_accuracy: number | null;
  description: string | null;
  vision: boolean;
}

export type UpdateObservation = <K extends keyof EditedObservation>(
  key: K,
  value: EditedObservation[K],
) => void;

export interface PostTaxon {
  // null when the match was unidentified, until the user picks a species
  name?: string | null;
  iconicTaxonId?: number | null;
  preferredCommonName?: string | null;
  taxaId?: number | null;
}

export type UpdateTaxon = (
  id: PostTaxon["taxaId"],
  commonName: PostTaxon["preferredCommonName"],
  scientificName: PostTaxon["name"],
) => void;

// A row in the species picker: a taxon to choose, or a section header
export interface Suggestion {
  header?: string;
  type?: string;
  image?: string | null;
  commonName?: string | null;
  scientificName?: string | null;
  id?: number | null;
  iconicTaxonId?: number | null;
}

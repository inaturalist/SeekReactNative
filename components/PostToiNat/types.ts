import type { EditedObservation, PostTaxon } from "../../types/domain";

export type UpdateObservation = <K extends keyof EditedObservation>(
  key: K,
  value: EditedObservation[K],
) => void;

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

import type { ObjectSchema } from "realm";
import Realm from "realm";

import { loadedOr } from "../../utility/asyncResult";
import { parseRecordedCoordinates } from "../../utility/coordinates";
import { parseTaxonId } from "../../utility/taxonId";
import type UploadPhotoRealm from "./UploadPhotoRealm";
import { uploadPhotoToPOJO } from "./UploadPhotoRealm";

class UploadObservationRealm extends Realm.Object<UploadObservationRealm> {
  declare uuid: string;
  declare observed_on_string: string | null;
  declare taxon_id: number | null;
  declare geoprivacy: string;
  declare captive_flag: boolean;
  declare place_guess: string | null;
  declare latitude: number | null;
  declare longitude: number | null;
  declare positional_accuracy: number | null;
  declare description: string | null;
  // Realm links can be null; saveObservationToRealm always sets photo
  declare photo: UploadPhotoRealm;
  declare vision: boolean;

  static schema: ObjectSchema = {
    name: "UploadObservationRealm",
    primaryKey: "uuid",
    properties: {
      uuid: "string",
      observed_on_string: "string?",
      taxon_id: "int?",
      geoprivacy: "string",
      captive_flag: "bool",
      place_guess: "string?",
      latitude: "float?",
      longitude: "float?",
      positional_accuracy: "int?",
      description: "string?",
      photo: "UploadPhotoRealm",
      vision: "bool",
    },
  };
}

const uploadObservationToPOJO = ( observation: UploadObservationRealm ) => ( {
  uuid: observation.uuid,
  observed_on_string: observation.observed_on_string,
  taxon_id: loadedOr( parseTaxonId( observation.taxon_id, "the local collection" ), null ),
  geoprivacy: observation.geoprivacy,
  captive_flag: observation.captive_flag,
  place_guess: observation.place_guess,
  ...parseRecordedCoordinates( observation.latitude, observation.longitude, "the local collection" ),
  positional_accuracy: observation.positional_accuracy,
  description: observation.description,
  photo: uploadPhotoToPOJO( observation.photo ),
  vision: observation.vision,
} );

type UploadObservationPOJO = ReturnType<typeof uploadObservationToPOJO>;

export default UploadObservationRealm;
export type { UploadObservationPOJO };
export { uploadObservationToPOJO };

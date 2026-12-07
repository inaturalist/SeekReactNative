import type { ObjectSchema } from "realm";
import Realm from "realm";

import type UploadPhotoRealm from "./UploadPhotoRealm";

class UploadObservationRealm extends Realm.Object<UploadObservationRealm> {
  uuid!: string;
  observed_on_string!: string | null;
  taxon_id!: number | null;
  geoprivacy!: string;
  captive_flag!: boolean;
  place_guess!: string | null;
  latitude!: number | null;
  longitude!: number | null;
  positional_accuracy!: number | null;
  description!: string | null;
  // Realm links can be null; saveObservationToRealm always sets photo. Revisit in #14
  photo!: UploadPhotoRealm;
  vision!: boolean;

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

export default UploadObservationRealm;

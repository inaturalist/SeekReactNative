import type { ObjectSchema } from "realm";
import Realm from "realm";

import type UploadPhotoRealm from "./UploadPhotoRealm";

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

export default UploadObservationRealm;

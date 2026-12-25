import type { ObjectSchema } from "realm";
import Realm from "realm";

import { loadedOr } from "../../utility/asyncResult";
import { parseObservationDate } from "../../utility/observationDate";

class PhotoRealm extends Realm.Object<PhotoRealm> {
  declare mediumUrl: string | null;
  declare backupUri: string | null;
  declare lastUpdated: Date | null;

  static schema: ObjectSchema = {
    name: "PhotoRealm",
    properties: {
      mediumUrl: "string?",
      backupUri: "string?",
      lastUpdated: "date?",
    },
  };
}

const photoToPOJO = ( photo: PhotoRealm ) => ( {
  mediumUrl: photo.mediumUrl,
  backupUri: photo.backupUri,
  lastUpdated: loadedOr( parseObservationDate( photo.lastUpdated, "the local collection" ), null ),
} );

export default PhotoRealm;
export { photoToPOJO };

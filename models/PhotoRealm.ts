import type { ObjectSchema } from "realm";
import Realm from "realm";

class PhotoRealm extends Realm.Object<PhotoRealm> {
  mediumUrl!: string | null;
  backupUri!: string | null;
  lastUpdated!: Date | null;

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
  lastUpdated: photo.lastUpdated,
} );

export default PhotoRealm;
export { photoToPOJO };

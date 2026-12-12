import type { ObjectSchema } from "realm";
import Realm from "realm";

class UploadPhotoRealm extends Realm.Object<UploadPhotoRealm> {
  declare id: number | null;
  declare uri: string;
  declare uploadSucceeded: boolean;
  declare uuid: string | null;
  declare notificationShown: boolean;
  declare uploadFailed: boolean;

  static schema: ObjectSchema = {
    name: "UploadPhotoRealm",
    properties: {
      id: "int?", // this is the observation id
      uri: "string", // the image saved to the user's camera roll
      uploadSucceeded: { type: "bool", default: false },
      uuid: "string?",
      notificationShown: { type: "bool", default: false },
      // this addresses edge case where the user can never complete upload
      // like if they deleted the photo from their camera roll
      // after posting to iNat
      uploadFailed: { type: "bool", default: false },
    },
  };
}

const uploadPhotoToPOJO = ( photo: UploadPhotoRealm ) => ( {
  id: photo.id,
  uri: photo.uri,
  uploadSucceeded: photo.uploadSucceeded,
  uuid: photo.uuid,
  notificationShown: photo.notificationShown,
  uploadFailed: photo.uploadFailed,
} );

type UploadPhotoPOJO = ReturnType<typeof uploadPhotoToPOJO>;

export default UploadPhotoRealm;
export type { UploadPhotoPOJO };
export { uploadPhotoToPOJO };

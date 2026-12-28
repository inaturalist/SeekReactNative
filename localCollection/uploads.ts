import Realm from "realm";
import * as createUUID from "uuid";

import type { EditedObservation } from "../types/domain";
import { hasLocation } from "../utility/coordinates";
import { invariant } from "../utility/invariant";
import realmConfig from "./models";
import type { UploadObservationPOJO } from "./models/UploadObservationRealm";
import UploadObservationRealm, { uploadObservationToPOJO } from "./models/UploadObservationRealm";
import type { UploadPhotoPOJO } from "./models/UploadPhotoRealm";
import UploadPhotoRealm, { uploadPhotoToPOJO } from "./models/UploadPhotoRealm";

// id is the iNaturalist observation id
const saveUploadSucceeded = async ( id: number | null ): Promise<void> => {
  // null would find the photo of another upload
  if ( !invariant( id !== null, "an uploaded photo has an iNaturalist observation" ) ) { return; }
  const realm = await Realm.open( realmConfig );
  const photo = realm.objects( UploadPhotoRealm ).filtered( "id == $0", id )[0];

  try {
    realm.write( ( ) => {
      photo.uploadSucceeded = true;
    } );
  } catch ( e ) {
    console.log( "couldn't set succeeded status: ", e );
  }
};

// id is the iNaturalist observation id
const saveUploadFailed = async ( id: number | null ): Promise<void> => {
  // null would find the photo of another upload
  if ( !invariant( id !== null, "an uploaded photo has an iNaturalist observation" ) ) { return; }
  const realm = await Realm.open( realmConfig );
  const photo = realm.objects( UploadPhotoRealm ).filtered( "id == $0", id )[0];

  try {
    realm.write( ( ) => {
      photo.uploadFailed = true;
    } );
  } catch ( e ) {
    console.log( "couldn't set failed status: ", e );
  }
};

// stores the iNaturalist observation id on the upload's photo and returns the photo; a failed write rejects
const saveObservationId = async ( uuid: string, id: number ): Promise<UploadPhotoPOJO> => {
  const realm = await Realm.open( realmConfig );
  const { photo } = realm.objects( UploadObservationRealm ).filtered( "uuid == $0", uuid )[0];
  realm.write( ( ) => {
    photo.id = id;
  } );
  return uploadPhotoToPOJO( photo );
};

// queues an observation and its photo for upload
const saveUpload = async ( observation: EditedObservation, uri: string ): Promise<UploadObservationPOJO> => {
  const realm = await Realm.open( realmConfig );
  invariant(
    observation.observed_on_string !== null && hasLocation( observation ),
    "an observation to upload has a date and a location"
  );
  const obsUUID = createUUID.v4();
  const photoUUID = createUUID.v4();

  realm.write( ( ) => {
    const photo = realm.create( UploadPhotoRealm, {
      uri,
      uploadSucceeded: false,
      uuid: photoUUID,
      notificationShown: false,
    } );
    realm.create( UploadObservationRealm, {
      ...observation,
      uuid: obsUUID,
      photo,
    }, true );
  } );

  return uploadObservationToPOJO( realm.objects( UploadObservationRealm ).filtered( "uuid == $0", obsUUID )[0] );
};

// uploads neither finished nor given up on
const pendingUploads = async ( ): Promise<UploadObservationPOJO[]> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( UploadObservationRealm )
    .filtered( "photo.uploadSucceeded == false AND photo.uploadFailed == false" )
    .map( uploadObservationToPOJO );
};

// uploads finished since the user was last told
const checkForNumSuccessfulUploads = async ( ): Promise<number> => {
  const realm = await Realm.open( realmConfig );

  return realm.objects( UploadPhotoRealm )
    .filtered( "uploadSucceeded == true AND notificationShown == false" ).length;
};

const markUploadsAsSeen = async ( ): Promise<void> => {
  const realm = await Realm.open( realmConfig );
  const uploads = realm.objects( UploadPhotoRealm );

  try {
    uploads.forEach( upload => {
      if ( upload.uploadSucceeded === true && upload.notificationShown === false ) {
        realm.write( ( ) => {
          upload.notificationShown = true;
        } );
      }
    } );
  } catch ( e ) {
    console.log( "couldn't mark uploads as seen in UploadPhotoRealm", e );
  }
};

const markCurrentUploadAsSeen = async ( { uuid }: { uuid: string } ): Promise<void> => {
  const realm = await Realm.open( realmConfig );

  try {
    const { photo } = realm.objects( UploadObservationRealm ).filtered( "uuid == $0", uuid )[0];
    if ( photo.notificationShown === false ) {
      realm.write( ( ) => {
        photo.notificationShown = true;
      } );
    }
  } catch ( e ) {
    console.log( "couldn't mark current upload as seen", e );
  }
};

export {
  checkForNumSuccessfulUploads,
  markCurrentUploadAsSeen,
  markUploadsAsSeen,
  pendingUploads,
  saveObservationId,
  saveUpload,
  saveUploadFailed,
  saveUploadSucceeded,
};

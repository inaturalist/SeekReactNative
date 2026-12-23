import type { TokenError } from "../api/jwt";
import { fetchJSONWebToken } from "../api/jwt";
import { createObservationPhoto } from "../api/observationPhotos";
import { createObservation } from "../api/observations";
import { fetchTaxon } from "../api/taxa";
import i18n from "../i18n";
import type { UploadObservationPOJO, UploadPhotoPOJO } from "../localCollection/types";
import { saveObservationId, saveUpload, saveUploadFailed, saveUploadSucceeded } from "../localCollection/uploads";
import { log } from "../react-native-logs.config";
import type { EditedObservation } from "../types/domain";
import { fetchAccessToken } from "./deviceSettings";
import { resizeImage } from "./photoHelpers";

const logger = log.extend( "uploadHelpers.js" );

// this was causing some users to only see internet errors, so removing this for the moment
// const fetchWithTimeout = ( timeout, fetch ) => Promise.race( [
//   fetch,
//   new Promise( ( _, reject ) =>
//       setTimeout( ( ) => reject( new Error( "timeout" ) ), timeout )
//     )
// ] );

const resizeImageForUpload = async ( uri: string, outputPath?: string ): Promise<string> => {
  return await resizeImage( uri, 2048, 2048, outputPath );
};

export type UploadError = TokenError | {
  error: {
    type: "photo" | "observation";
    errorText?: string;
  };
};

const errorMessage = ( e: unknown ): string | undefined => ( e as { message?: string } ).message;

const appendPhotoToObservation = async (
  photo: UploadPhotoPOJO,
  token: string,
  uri: string,
): Promise<boolean | UploadError | undefined> => {
  const { id, uuid } = photo;
  const photoParams = {
    "observation_photo[observation_id]": id,
    "observation_photo[uuid]": uuid,
  };

  const options = { api_token: token };

  try {
    await createObservationPhoto( photoParams, uri, options );
    return true;
  } catch ( e ) {
    const message = errorMessage( e );
    if ( message === "timeout" ) {
      return {
        error: {
          type: "timeout",
        },
      };
    }

    // when there's no error message, this can be caused by upload starting when user first posts from posting screen
    // and then immediately going to home screen, where a second upload will start while first is still in progress
    if ( message ) {
      return {
        error: {
          type: "photo",
          errorText: message,
        },
      };
    }
  }
};

const uploadPhoto = async ( photo: UploadPhotoPOJO, token: string ): Promise<boolean | UploadError | undefined> => {
  const { uri, id } = photo;

  // const alreadyResized = uri.includes( "/SeekUploads" );

  // now that we're resizing when creating the realm observation, this is unnecessary
  // except for photos that were already stored with the cameraroll uri
  const resizedPhoto = await resizeImageForUpload( uri );

  if ( !resizedPhoto ) {
    // if upload cannot complete because there is no longer a photo to upload
    // save this setting so Seek does not keep trying to upload it (and crashing each time)
    saveUploadFailed( id );
    return {
      error: {
        type: "photo",
        errorText: i18n.t( "post_to_inat_card.error_photo" ),
      },
    };
  }
  const photoUpload = await appendPhotoToObservation( photo, token, resizedPhoto );

  if ( photoUpload === true ) {
    saveUploadSucceeded( id );
    return true;
  }
  return photoUpload;
};

const checkInactiveTaxonIds = async ( id: number | null ): Promise<number | null> => {
  if ( id === null ) { return id; }
  try {
    const { results } = await fetchTaxon( id );
    const isActive = results[0].is_active;
    const synonymousTaxonIds = results[0].current_synonymous_taxon_ids;
    const ancestorIds = results[0].ancestor_ids;

    if ( isActive ) { return id; }

    // if taxon replaced by 1 taxon, swap in the new taxon id
    if ( synonymousTaxonIds?.length === 1 ) {
      return synonymousTaxonIds[0];
    } else {
      // if no longer active or taxon replaced by 2 taxa, roll up to nearest common ancestor
      return ancestorIds[ancestorIds.length - 1];
    }
  } catch ( _e ) {
    return id;
  }
};

type UploadResult = boolean | UploadError | undefined;

// Uploads that are currently in progress, keyed by observation uuid.
// Posting starts an upload right away, and the home screen starts uploads for
// all pending observations when it gets focus. Without this, both would upload
// the same observation at the same time; the second photo upload would fail
// without an error message, and the upload status on the home screen would
// never update.
const uploadsInProgress = new Map<string, Promise<UploadResult>>( );

const performUpload = async (
  observation: UploadObservationPOJO,
): Promise<UploadResult> => {
  const login = await fetchAccessToken( );
  logger.debug( `login: ${login}` );
  const taxonId = await checkInactiveTaxonIds( observation.taxon_id );
  logger.debug( `taxonId: ${taxonId}` );


  const params = {
    // realm doesn't let you use spread operator, apparently
    observation: {
      uuid: observation.uuid,
      observed_on_string: observation.observed_on_string,
      taxon_id: taxonId,
      geoprivacy: observation.geoprivacy,
      captive_flag: observation.captive_flag,
      place_guess: observation.place_guess,
      latitude: observation.latitude,
      longitude: observation.longitude,
      positional_accuracy: observation.positional_accuracy,
      description: observation.description,
      // this shows that the id is recommended by computer vision
      owners_identification_from_vision_requested: observation.vision,
    },
  };

  const token = await fetchJSONWebToken( login );

  // catch server downtime or login token error
  if ( typeof token === "object" ) {
    logger.debug( "token is an object that indicates a server downtime or login token error" );
    return token;
  }
  const options = { api_token: token };
  logger.debug( `options.api_token: ${options.api_token}` );

  try {
    if ( !observation.photo.id ) {
      const response = await createObservation( params, options );
      const { id } = response[0];
      logger.debug( `id: ${id}` );

      // a failed write rejects, and is reported as an observation error below
      const photo = await saveObservationId( observation.uuid, id );
      return await uploadPhoto( photo, token );
    } else {
      // don't try to create an observation which has already been uploaded to
      // iNat; this leads to limitless repeat identifications if a user suggests a different identification
      // than what's stored in observation.taxon_id via iNat web/apps
      return await uploadPhoto( observation.photo, token );
    }
  } catch ( e ) {
    logger.debug( `error: ${e}` );
    const message = errorMessage( e );
    if ( message === "timeout" ) {
      return {
        error: {
          type: "timeout",
        },
      };
    }
    return {
      error: {
        type: "observation",
        errorText: message,
      },
    };
  }
};

const uploadObservation = ( observation: UploadObservationPOJO ): Promise<UploadResult> => {
  const { uuid } = observation;
  const inProgress = uploadsInProgress.get( uuid );
  if ( inProgress ) {
    return inProgress;
  }

  const upload = performUpload( observation ).finally( ( ) => {
    uploadsInProgress.delete( uuid );
  } );
  uploadsInProgress.set( uuid, upload );
  return upload;
};

const saveObservationToRealm = async (
  observation: EditedObservation,
  uri: string,
): Promise<boolean | UploadError | undefined> => {
  try {
    const saved = await saveUpload( observation, uri );
    return uploadObservation( saved );
  } catch ( e ) {
    console.log( "couldn't save observation to UploadObservationRealm", e );
    logger.debug( `saveObservationToRealm error: ${e}` );
  }
};

export {
  resizeImageForUpload,
  saveObservationToRealm,
  uploadObservation,
};

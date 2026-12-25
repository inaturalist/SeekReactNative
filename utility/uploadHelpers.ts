import { fetchJSONWebToken } from "../api/jwt";
import { createObservationPhoto } from "../api/observationPhotos";
import { createObservation } from "../api/observations";
import { fetchTaxon } from "../api/taxa";
import i18n from "../i18n";
import type { UploadObservationPOJO, UploadPhotoPOJO } from "../localCollection/types";
import { saveObservationId, saveUpload, saveUploadFailed, saveUploadSucceeded } from "../localCollection/uploads";
import { log } from "../react-native-logs.config";
import type { EditedObservation } from "../types/domain";
import assertNever from "./assertNever";
import { fetchAccessToken } from "./deviceSettings";
import { resizeImage } from "./photoHelpers";
import type { FailedUpload, FinishedUpload, UploadFailure, Uploading } from "./uploadState";
import { queued, transition } from "./uploadState";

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

const toFailure = ( e: unknown ): UploadFailure => {
  const { message } = e as { message?: string };
  return message === "timeout" ? { type: "timeout" } : { type: "unknown", errorText: message ?? "" };
};

const createObservationOnINat = async ( observation: UploadObservationPOJO, token: string ): Promise<UploadPhotoPOJO> => {
  const taxonId = await checkInactiveTaxonIds( observation.taxon_id );
  logger.debug( `taxonId: ${taxonId}` );

  const response = await createObservation( {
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
  }, { api_token: token } );
  const { id } = response[0];
  logger.debug( `id: ${id}` );

  return saveObservationId( observation.uuid, id );
};

// Does the work a state stands for and moves on to the next
const advance = async ( state: Uploading ): Promise<Uploading | FinishedUpload> => {
  try {
    switch ( state.status ) {
      case "authorizing": {
        const token = await fetchJSONWebToken( await fetchAccessToken( ) );
        // server downtime or login token error
        if ( token.status === "failed" ) { return transition( state, { type: "fail", error: token.error } ); }
        // the server gives no token to a user it doesn't know
        return token.data
          ? transition( state, { type: "authorized", token: token.data } )
          : transition( state, { type: "fail", error: { type: "login" } } );
      }
      case "creating":
        return transition( state, {
          type: "created",
          photo: await createObservationOnINat( state.observation, state.token ),
        } );
      case "sendingPhoto": {
        const { id, uuid, uri } = state.photo;
        // now that we're resizing when creating the realm observation, this is unnecessary
        // except for photos that were already stored with the cameraroll uri
        const resizedPhoto = await resizeImageForUpload( uri );
        if ( !resizedPhoto ) {
          // there is no longer a photo to upload
          // save this setting so Seek does not keep trying to upload it (and crashing each time)
          await saveUploadFailed( id );
          return transition( state, {
            type: "fail",
            error: { type: "unknown", errorText: i18n.t( "post_to_inat_card.error_photo" ) },
          } );
        }
        await createObservationPhoto( {
          "observation_photo[observation_id]": id,
          "observation_photo[uuid]": uuid,
        }, resizedPhoto, { api_token: state.token } );
        await saveUploadSucceeded( id );
        return transition( state, { type: "photoSent" } );
      }
      default:
        return assertNever( state );
    }
  } catch ( e ) {
    logger.debug( `error while ${state.status}: ${e}` );
    return transition( state, { type: "fail", error: toFailure( e ) } );
  }
};

const run = async ( start: Uploading ): Promise<FinishedUpload> => {
  let state: Uploading | FinishedUpload = start;
  while ( state.status !== "uploaded" && state.status !== "failed" ) {
    state = await advance( state );
  }
  return state;
};

// Uploads in progress, and those that failed since the app started, keyed by observation uuid.
// Posting starts an upload right away, and the home screen starts uploads for
// all pending observations when it gets focus. Without this, both would upload
// the same observation at the same time.
// An uploaded one is dropped: when saving that it is done failed, it is still pending and has to run again.
const uploads = new Map<string, Promise<FinishedUpload> | FailedUpload>( );

const uploadObservation = async ( observation: UploadObservationPOJO ): Promise<FinishedUpload> => {
  const { uuid } = observation;
  const previous = uploads.get( uuid ) ?? queued;
  if ( !( "status" in previous ) ) { return previous; }

  const upload = run( transition( previous, { type: "start", observation } ) );
  uploads.set( uuid, upload );
  const finished = await upload;
  if ( finished.status === "failed" ) {
    uploads.set( uuid, finished );
  } else {
    uploads.delete( uuid );
  }
  return finished;
};

const saveObservationToRealm = async (
  observation: EditedObservation,
  uri: string,
): Promise<FinishedUpload | undefined> => {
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

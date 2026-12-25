import type { TokenError } from "../api/jwt";
import type { UploadObservationPOJO, UploadPhotoPOJO } from "../localCollection/types";
import assertNever from "./assertNever";

type UploadFailure = TokenError["error"] | { type: "unknown"; errorText?: string };

// Where the upload of one observation to iNaturalist stands
interface Queued { status: "queued" }
interface Authorizing { status: "authorizing"; observation: UploadObservationPOJO }
interface Creating { status: "creating"; observation: UploadObservationPOJO; token: string }
interface SendingPhoto { status: "sendingPhoto"; photo: UploadPhotoPOJO; token: string }
interface Uploaded { status: "uploaded" }
interface Failed { status: "failed"; error: UploadFailure }

type Uploading = Authorizing | Creating | SendingPhoto;
type FinishedUpload = Uploaded | Failed;
type UploadState = Queued | Uploading | FinishedUpload;

interface Start { type: "start"; observation: UploadObservationPOJO }
interface Authorized { type: "authorized"; token: string }
// the photo carries the id of the created observation
interface Created { type: "created"; photo: UploadPhotoPOJO }
interface PhotoSent { type: "photoSent" }
interface Fail { type: "fail"; error: UploadFailure }

const queued: Queued = { status: "queued" };

// The only way from one state to the next. Each overload is a move that exists; any other fails the type-check.
function transition( state: Queued | Failed, event: Start ): Authorizing;
function transition( state: Authorizing, event: Authorized ): Creating | SendingPhoto;
function transition( state: Creating, event: Created ): SendingPhoto;
function transition( state: SendingPhoto, event: PhotoSent ): Uploaded;
function transition( state: Uploading, event: Fail ): Failed;
function transition( state: UploadState, event: Start | Authorized | Created | PhotoSent | Fail ): UploadState {
  switch ( event.type ) {
    case "start":
      return { status: "authorizing", observation: event.observation };
    case "authorized": {
      const { observation } = state as Authorizing;
      // iNaturalist has the observation when an earlier try failed at the photo. Creating it again would lead to
      // limitless repeat identifications if the user suggests another one on iNaturalist
      return observation.photo.id
        ? { status: "sendingPhoto", photo: observation.photo, token: event.token }
        : { status: "creating", observation, token: event.token };
    }
    case "created":
      return { status: "sendingPhoto", photo: event.photo, token: ( state as Creating ).token };
    case "photoSent":
      return { status: "uploaded" };
    case "fail":
      return { status: "failed", error: event.error };
    default:
      return assertNever( event );
  }
}

export type { Failed as FailedUpload, FinishedUpload, UploadFailure, Uploading, UploadState };
export { queued, transition };

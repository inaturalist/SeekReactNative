import type { Prediction } from "vision-camera-plugin-inatvision";

import assertNever from "../../../utility/assertNever";

type CameraFailure = { type: "permissions" } | { type: "camera" | "classifier" | "take"; reason?: string };

// What the AR camera is doing
// the camera starts, until the first answer of the classifier
interface Loading { status: "loading" }
interface Scanning { status: "scanning"; predictions: Prediction[] }
// the shutter was pressed; the camera runs until it has the photo
interface Capturing { status: "capturing"; predictions: Prediction[] }
// the camera is paused while the photo is saved and matched
interface Captured { status: "captured"; predictions: Prediction[] }
// the camera is paused behind the photo gallery
interface InGallery { status: "inGallery"; resume: Live }
interface Failed { status: "failed"; error: CameraFailure }

type Live = Loading | Scanning;
type CameraState = Live | Capturing | Captured | InGallery | Failed;

interface Detect { type: "detect"; predictions: Prediction[] }
interface PressShutter { type: "pressShutter" }
interface Capture { type: "capture" }
interface OpenGallery { type: "openGallery" }
interface CloseGallery { type: "closeGallery" }
interface Fail { type: "fail"; error: CameraFailure }
interface ChangeFilter { type: "changeFilter" }
// the screen came into focus, which starts the camera again
interface Restart { type: "restart" }

const loading: Loading = { status: "loading" };

const predictionsIn = ( state: CameraState ): Prediction[] => {
  switch ( state.status ) {
    case "loading":
    case "failed":
      return [];
    case "scanning":
    case "capturing":
    case "captured":
      return state.predictions;
    case "inGallery":
      return predictionsIn( state.resume );
    default:
      return assertNever( state );
  }
};

const isLive = ( state: CameraState ): state is Live => state.status === "loading" || state.status === "scanning";

// The only way from one state to the next. Each overload is a move that exists; any other fails the type-check.
function transition( state: Live, event: Detect ): Scanning;
function transition( state: Scanning, event: PressShutter ): Capturing;
function transition( state: Capturing, event: Capture ): Captured;
function transition( state: Live, event: OpenGallery ): InGallery;
function transition( state: InGallery, event: CloseGallery ): Live;
function transition( state: CameraState, event: Fail ): Failed;
function transition( state: Live, event: ChangeFilter ): Live;
function transition( state: CameraState, event: Restart ): Loading;
function transition(
  state: CameraState,
  event: Detect | PressShutter | Capture | OpenGallery | CloseGallery | Fail | ChangeFilter | Restart,
): CameraState {
  switch ( event.type ) {
    case "detect":
      return { status: "scanning", predictions: event.predictions };
    case "pressShutter":
      return { status: "capturing", predictions: predictionsIn( state ) };
    case "capture":
      return { status: "captured", predictions: predictionsIn( state ) };
    case "openGallery":
      return { status: "inGallery", resume: state as Live };
    case "closeGallery":
      return ( state as InGallery ).resume;
    case "fail":
      return { status: "failed", error: event.error };
    case "changeFilter":
      return state.status === "loading" ? state : { status: "scanning", predictions: [] };
    case "restart":
      return loading;
    default:
      return assertNever( event );
  }
}

export type { CameraFailure, CameraState };
export { isLive, loading, predictionsIn, transition };

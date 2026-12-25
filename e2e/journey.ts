// Steps that the journeys share
import { by, device, element, waitFor } from "detox";

import { startServer, stopServer } from "./fakeServer";

const TIMEOUT = 15_000;
// After the shutter tap the real example model runs on the photo, which takes ~16s on CI simulators
const PREDICTION_TIMEOUT = 60_000;

const seen = ( matcher: Detox.NativeMatcher, timeout = TIMEOUT ) => waitFor( element( matcher ) ).toBeVisible( ).withTimeout( timeout );

const tap = async ( matcher: Detox.NativeMatcher, timeout = TIMEOUT ) => {
  await seen( matcher, timeout );
  await element( matcher ).tap( );
};

// Each journey starts as a new user: call it at the top of a describe
const startAsNewUser = ( ) => {
  beforeAll( async ( ) => {
    await startServer( );
    await device.launchApp( {
      newInstance: true,
      delete: true,
      permissions: { location: "always", camera: "YES", microphone: "YES", medialibrary: "YES", photos: "YES" },
      languageAndLocale: { language: "en", locale: "US" },
    } );
  } );

  afterAll( stopServer );
};

// the box over the home screen on its first visit
const closeWelcome = async ( ) => {
  await seen( by.text( "GET STARTED" ) );
  await tap( by.text( "CONTINUE" ) );
  await seen( by.text( "SPECIES NEARBY" ) );
};

const skipIntroduction = async ( ) => {
  await tap( by.text( "Skip for now" ) );
  await closeWelcome( );
};

const openMenuItem = async ( item: string ) => {
  await tap( by.label( "Open menu" ) );
  await tap( by.id( `side-menu-${item}` ) );
};

const openCamera = async ( ) => {
  await tap( by.id( "openCameraButton" ) );
  await tap( by.id( "warningContinue" ) );
};

const takePhoto = async ( ) => {
  // the camera has recognized something
  await seen( by.id( "headerPrediction" ) );
  await tap( by.id( "takePhotoButton" ) );
  await seen( by.id( "taxonText" ), PREDICTION_TIMEOUT );
};

export {
  closeWelcome,
  openCamera,
  openMenuItem,
  PREDICTION_TIMEOUT,
  seen,
  skipIntroduction,
  startAsNewUser,
  takePhoto,
  tap,
};

// Steps that the journeys share
import { by, device, element, waitFor } from "detox";

import { startServer, stopServer } from "./fakeServer";

const TIMEOUT = 15_000;
// From the shutter tap to the match, which takes ~16s on CI simulators
const MATCH_TIMEOUT = 60_000;

const seen = ( matcher: Detox.NativeMatcher, timeout = TIMEOUT ) => waitFor( element( matcher ) ).toBeVisible( ).withTimeout( timeout );

// for what is below the fold or only on screen for a moment
const exists = ( matcher: Detox.NativeMatcher ) => waitFor( element( matcher ).atIndex( 0 ) ).toExist( ).withTimeout( TIMEOUT );

const tap = async ( matcher: Detox.NativeMatcher, timeout = TIMEOUT ) => {
  await seen( matcher, timeout );
  await element( matcher ).tap( );
};

const languageAndLocale = { language: "en", locale: "US" };

const relaunch = ( ) => device.launchApp( { newInstance: true, languageAndLocale } );

// Each journey starts as a new user: call it at the top of a describe
const startAsNewUser = ( ) => {
  beforeAll( async ( ) => {
    await startServer( );
    await device.launchApp( {
      newInstance: true,
      delete: true,
      permissions: { location: "always", camera: "YES", microphone: "YES", medialibrary: "YES", photos: "YES" },
      languageAndLocale,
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

// a second drawer opens over the first with each match, so the menu can be on screen and behind it
const tapVisible = async ( matcher: Detox.NativeMatcher ) => {
  await exists( matcher );
  const attributes = await element( matcher ).getAttributes( );
  const index = "elements" in attributes ? attributes.elements.findIndex( ( { visible } ) => visible ) : 0;
  await element( matcher ).atIndex( index ).tap( );
};

const openMenuItem = async ( item: string ) => {
  await tapVisible( by.label( "Open menu" ) );
  await tapVisible( by.id( `side-menu-${item}` ) );
};

const openCamera = async ( ) => {
  await tap( by.id( "openCameraButton" ) );
  await tap( by.id( "warningContinue" ) );
};

const takePhoto = async ( ) => {
  // the camera has recognized something
  await seen( by.id( "headerPrediction" ) );
  await tap( by.id( "takePhotoButton" ) );
  await seen( by.id( "taxonText" ), MATCH_TIMEOUT );
};

export {
  closeWelcome,
  exists,
  MATCH_TIMEOUT,
  openCamera,
  openMenuItem,
  relaunch,
  seen,
  skipIntroduction,
  startAsNewUser,
  takePhoto,
  tap,
};

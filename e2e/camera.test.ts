import { by, device, element, expect, waitFor } from "detox";

const TIMEOUT = 15_000;
// After the shutter tap the real example model runs on the photo, which takes ~16s on CI simulators
const PREDICTION_TIMEOUT = 60_000;
// The full flow takes ~100-125s on CI simulators, over Jest's default 120s from e2e/jest.config.js
const TEST_TIMEOUT = 300_000;

const openMenuItem = async ( item: string ) => {
  await element( by.label( "Open menu" ) ).tap();
  const menuItem = element( by.id( `side-menu-${item}` ) );
  await waitFor( menuItem ).toBeVisible().withTimeout( TIMEOUT );
  await menuItem.tap();
};

describe( "Camera test", () => {
  beforeAll( async () => {
    await device.launchApp( {
      newInstance: true,
      permissions: { location: "always", camera: "YES", microphone: "YES", medialibrary: "YES", photos: "YES" },
      languageAndLocale: { language: "en", locale: "US" },
    } );
  } );

  beforeEach( async () => {
    await device.reloadReactNative();
  } );

  it( "should navigate to camera screen", async () => {
    // Await the loading of the home screen
    const getStarted = element( by.text( "GET STARTED" ) );
    await waitFor( getStarted ).toBeVisible().withTimeout( TIMEOUT );
    const continueButton = element( by.text( "CONTINUE" ) );
    await waitFor( continueButton ).toBeVisible().withTimeout( TIMEOUT );
    await continueButton.tap();
    const speciesNearby = element( by.text( "SPECIES NEARBY" ) );
    await waitFor( speciesNearby ).toBeVisible().withTimeout( TIMEOUT );
    // The latest challenge (December 2024) is "observe 10 species" of any taxon,
    // so it includes whatever taxon the example model matches
    const challengeName = "seek_2024_challenges.december_2024_challenge_name_solstice";
    // Before the first photo: challenge not started yet
    await openMenuItem( "challenges" );
    const startNow = element( by.label( `Start now${challengeName}` ) );
    await waitFor( startNow ).toBeVisible().withTimeout( TIMEOUT );
    await element( by.id( `challenge-card-${challengeName}` ) ).tap();
    const startChallenge = element( by.text( "START THE CHALLENGE" ) );
    await waitFor( startChallenge ).toBeVisible().withTimeout( TIMEOUT );
    await startChallenge.tap();
    await waitFor( element( by.text( "0 observed so far" ) ) ).toExist().withTimeout( TIMEOUT );
    // Before the first photo: no observations
    await openMenuItem( "observations" );
    await waitFor( element( by.text( "YOU DON’T HAVE ANY OBSERVATIONS YET!" ) ) ).toBeVisible().withTimeout( TIMEOUT );
    await expect( element( by.id( "observation-card" ) ) ).not.toExist();
    // Before the first photo: no species badge earned
    await openMenuItem( "achievements" );
    await waitFor( element( by.id( "species-badge-empty" ) ).atIndex( 0 ) ).toExist().withTimeout( TIMEOUT );
    await expect( element( by.id( "species-badge-earned" ) ) ).not.toExist();
    // Navigate to the camera screen
    const cameraButton = element( by.id( "openCameraButton" ) );
    await waitFor( cameraButton ).toBeVisible().withTimeout( TIMEOUT );
    await cameraButton.tap();
    // Close warning modal
    const warningContinue = await element( by.id( "warningContinue" ) );
    await waitFor( warningContinue ).toBeVisible().withTimeout( TIMEOUT );
    await warningContinue.tap();
    // Check that the mocked cv suggestion is visible
    const taxonResult = element( by.id( "headerPrediction" ) );
    await waitFor( taxonResult ).toBeVisible().withTimeout( TIMEOUT );
    // Tap the take photo button
    const takePhotoButton = element( by.id( "takePhotoButton" ) );
    await waitFor( takePhotoButton ).toBeVisible().withTimeout( TIMEOUT );
    await takePhotoButton.tap();
    // Check for taxa text on the screen
    const taxaText = element( by.id( "taxonText" ) );
    await waitFor( taxaText ).toBeVisible().withTimeout( PREDICTION_TIMEOUT );
    const newObs = element( by.text( "YOU OBSERVED A NEW SPECIES!" ) );
    await waitFor( newObs ).toBeVisible().withTimeout( TIMEOUT );
    // Toasts only render once a badge was earned / the challenge progressed.
    // Check existence, not visibility: they slide in for ~4s, too short to catch reliably on CI.
    // First species of its iconic taxon earns a badge
    const badgeToast = element( by.text( "View badge" ) );
    await waitFor( badgeToast ).toExist().withTimeout( TIMEOUT );
    // The started challenge progressed
    const challengeToast = element( by.text( "You found another species!" ) );
    await waitFor( challengeToast ).toExist().withTimeout( TIMEOUT );
    // Head back to camera
    const backToCamera = element( by.id( "backToCamera" ) );
    await waitFor( backToCamera ).toBeVisible().withTimeout( TIMEOUT );
    await backToCamera.tap();
    // Tap the take photo button again
    const takePhotoButton2 = element( by.id( "takePhotoButton" ) );
    await waitFor( takePhotoButton2 ).toBeVisible().withTimeout( TIMEOUT );
    await takePhotoButton2.tap();
    // Check for taxa text on the screen
    const replacePhoto = element( by.id( "replacePhoto" ) );
    await waitFor( replacePhoto ).toBeVisible().withTimeout( PREDICTION_TIMEOUT );
    await replacePhoto.tap();
    const resighted = element( by.text( "YOU RESIGHTED A SPECIES!" ) );
    await waitFor( resighted ).toBeVisible().withTimeout( TIMEOUT );
    // Go to species details and check details were loaded from the API
    const viewSpecies = element( by.text( "VIEW SPECIES" ) );
    await waitFor( viewSpecies ).toBeVisible().withTimeout( TIMEOUT );
    await viewSpecies.tap();
    const aboutFromApi = element( by.id( "aboutWikipediaSource" ) );
    await waitFor( aboutFromApi ).toExist().withTimeout( TIMEOUT );
    // Back to the match screen
    await element( by.label( "Go back to previous screen" ) ).tap();
    await waitFor( resighted ).toBeVisible().withTimeout( TIMEOUT );
    // After the photo: challenge started and shows progress
    await openMenuItem( "challenges" );
    const challengeCard = element( by.id( `challenge-card-${challengeName}` ) );
    await waitFor( challengeCard ).toBeVisible().withTimeout( TIMEOUT );
    await expect( startNow ).not.toExist();
    await challengeCard.tap();
    await waitFor( element( by.text( "1 observed so far" ) ) ).toExist().withTimeout( TIMEOUT );
    // After the photo: the observation is listed
    await openMenuItem( "observations" );
    await waitFor( element( by.id( "observation-card" ) ).atIndex( 0 ) ).toExist().withTimeout( TIMEOUT );
    await expect( element( by.text( "YOU DON’T HAVE ANY OBSERVATIONS YET!" ) ) ).not.toExist();
    // After the photo: a species badge is earned
    await openMenuItem( "achievements" );
    await waitFor( element( by.id( "species-badge-earned" ) ).atIndex( 0 ) ).toExist().withTimeout( TIMEOUT );
  }, TEST_TIMEOUT );
} );

import { by, device, element, waitFor } from "detox";

const TIMEOUT = 15_000;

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
    // Start the latest challenge (December 2024, "observe 10 species" of any taxon,
    // so it includes whatever taxon the example model matches)
    // The dismissed onboarding modal lingers in the view hierarchy and covers the side menu items
    await waitFor( getStarted ).not.toExist().withTimeout( TIMEOUT );
    await element( by.label( "Open menu" ) ).tap();
    const challengesMenuItem = element( by.label( "CHALLENGES" ).withAncestor( by.id( "side-menu" ) ) );
    await waitFor( challengesMenuItem ).toBeVisible().withTimeout( TIMEOUT );
    await challengesMenuItem.tap();
    const startChallenge = element(
      by.label( "Start nowseek_2024_challenges.december_2024_challenge_name_solstice" ),
    );
    await waitFor( startChallenge ).toBeVisible().withTimeout( TIMEOUT );
    await startChallenge.tap();
    // Navigate to the camera screen (from the challenge details screen)
    const cameraButton = await element( by.id( "openCameraButton" ) );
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
    await waitFor( taxaText ).toBeVisible().withTimeout( TIMEOUT );
    const newObs = element( by.text( "YOU OBSERVED A NEW SPECIES!" ) );
    await waitFor( newObs ).toBeVisible().withTimeout( TIMEOUT );
    // First species of its iconic taxon earns a badge, toast is shown first
    const badgeToast = element( by.text( "View badge" ) );
    await waitFor( badgeToast ).toBeVisible().withTimeout( TIMEOUT );
    // Then the challenge progress toast
    const challengeToast = element( by.text( "You found another species!" ) );
    await waitFor( challengeToast ).toBeVisible().withTimeout( TIMEOUT );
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
    await waitFor( replacePhoto ).toBeVisible().withTimeout( TIMEOUT );
    await replacePhoto.tap();
    const resighted = element( by.text( "YOU RESIGHTED A SPECIES!" ) );
    await waitFor( resighted ).toBeVisible().withTimeout( TIMEOUT );
    // Go to species details and check details were loaded from the API
    const viewSpecies = element( by.text( "VIEW SPECIES" ) );
    await waitFor( viewSpecies ).toBeVisible().withTimeout( TIMEOUT );
    await viewSpecies.tap();
    const aboutFromApi = element( by.id( "aboutWikipediaSource" ) );
    await waitFor( aboutFromApi ).toExist().withTimeout( TIMEOUT );
  } );
} );

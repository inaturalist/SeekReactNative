import { by, element, expect, waitFor } from "detox";

import { openCamera, openMenuItem, PREDICTION_TIMEOUT, seen, skipIntroduction, startAsNewUser, takePhoto, tap } from "./journey";

const NO_OBSERVATIONS = "YOU DON’T HAVE ANY OBSERVATIONS YET!";
const card = by.id( "observation-card" );

// the example model runs twice, for up to a minute each on CI
jest.setTimeout( 240_000 );

describe( "an observation", ( ) => {
  startAsNewUser( );

  it( "gets a newer photo, is listed, viewed and deleted", async ( ) => {
    await skipIntroduction( );
    await openMenuItem( "observations" );
    await seen( by.text( NO_OBSERVATIONS ) );

    await openCamera( );
    await takePhoto( );

    await tap( by.id( "backToCamera" ) );
    await tap( by.id( "takePhotoButton" ) );
    await tap( by.id( "replacePhoto" ), PREDICTION_TIMEOUT );
    await seen( by.text( "YOU RESIGHTED A SPECIES!" ) );

    await openMenuItem( "observations" );
    await seen( card );
    // without a common name the card shows the scientific name twice
    await expect( element( by.text( "Sempervivum tectorum" ).withAncestor( card ) ).atIndex( 0 ) ).toBeVisible( );

    await tap( card );
    // below the fold, and only there once the server's details have arrived
    await waitFor( element( by.id( "aboutWikipediaSource" ) ) ).toExist( ).withTimeout( 15_000 );
    await tap( by.label( "Go back to previous screen" ) );

    await seen( card );
    await element( card ).scrollTo( "right" );
    await tap( by.label( "Delete species" ) );
    await tap( by.text( "YES, DELETE IT FROM MY OBSERVATIONS" ) );
    await seen( by.text( NO_OBSERVATIONS ) );
    await expect( element( card ) ).not.toExist( );
  } );
} );

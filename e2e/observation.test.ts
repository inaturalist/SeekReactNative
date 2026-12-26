import { by, element, expect } from "detox";

import { exists, MATCH_TIMEOUT, openCamera, openMenuItem, seen, skipIntroduction, startAsNewUser, takePhoto, tap } from "./journey";

const NO_OBSERVATIONS = "YOU DON’T HAVE ANY OBSERVATIONS YET!";
const card = by.id( "observation-card" );

const viewSpeciesDetails = async ( ) => {
  // below the fold, and only there once the server's details have arrived
  await exists( by.id( "aboutWikipediaSource" ) );
  await tap( by.label( "Go back to previous screen" ) );
};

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
    await tap( by.id( "replacePhoto" ), MATCH_TIMEOUT );
    await seen( by.text( "YOU RESIGHTED A SPECIES!" ) );

    await tap( by.text( "VIEW SPECIES" ) );
    await viewSpeciesDetails( );
    await seen( by.text( "YOU RESIGHTED A SPECIES!" ) );

    await openMenuItem( "observations" );
    await seen( card );
    // without a common name the card shows the scientific name twice
    await expect( element( by.text( "Sempervivum tectorum" ).withAncestor( card ) ).atIndex( 0 ) ).toBeVisible( );

    await tap( card );
    await viewSpeciesDetails( );

    await seen( card );
    await element( card ).scrollTo( "right" );
    await tap( by.label( "Delete species" ) );
    await tap( by.text( "YES, DELETE IT FROM MY OBSERVATIONS" ) );
    await seen( by.text( NO_OBSERVATIONS ) );
    await expect( element( card ) ).not.toExist( );
  } );
} );

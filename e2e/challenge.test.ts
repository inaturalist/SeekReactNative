import { by, element, expect, waitFor } from "detox";

import { openCamera, openMenuItem, seen, skipIntroduction, startAsNewUser, takePhoto, tap } from "./journey";

// one of its eight species is a flowering plant, which is what the photo shows
const card = by.id( "challenge-card-seek_2024_challenges.march_2024_challenge_name_stewardship" );

const exists = ( matcher: Detox.NativeMatcher ) => waitFor( element( matcher ).atIndex( 0 ) ).toExist( ).withTimeout( 15_000 );

const openChallenge = async ( ) => {
  await openMenuItem( "challenges" );
  // from the middle, as the footer covers the bottom
  await waitFor( element( card ) ).toBeVisible( ).whileElement( by.id( "challenge-list" ) ).scroll( 300, "down", NaN, 0.5 );
  await tap( card );
};

describe( "a challenge", ( ) => {
  startAsNewUser( );

  it( "progresses with the observation that completes a mission, which also earns a badge", async ( ) => {
    await skipIntroduction( );
    await openMenuItem( "achievements" );
    await exists( by.id( "species-badge-empty" ) );
    await expect( element( by.id( "species-badge-earned" ) ) ).not.toExist( );

    await openChallenge( );
    await tap( by.text( "START THE CHALLENGE" ) );
    await exists( by.text( "0 observed so far" ) );
    await expect( element( by.text( "1 observed so far" ) ) ).not.toExist( );

    await openCamera( );
    await takePhoto( );
    // these slide in for 4 seconds, too short to catch them visible on CI
    await exists( by.text( "View badge" ) );
    await exists( by.text( "You found another species!" ) );

    await openChallenge( );
    await seen( by.text( "13%" ) );
    await exists( by.text( "1 observed so far" ) );

    await openMenuItem( "achievements" );
    await exists( by.id( "species-badge-earned" ) );
  } );
} );

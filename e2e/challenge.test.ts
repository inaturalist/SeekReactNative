import { by, element, expect, waitFor } from "detox";

import { exists, openCamera, openMenuItem, seen, skipIntroduction, startAsNewUser, takePhoto, tap } from "./journey";

const NAME = "seek_2024_challenges.march_2024_challenge_name_stewardship";
const card = by.id( `challenge-card-${NAME}` );
const startNow = by.label( `Start now${NAME}` );
// one of its eight species is a flowering plant, which is what the photo shows
const completed = by.id( "completed-natgeo_challenges.june_2021_mission_3" );

const findChallenge = async ( ) => {
  await openMenuItem( "challenges" );
  // from the middle, as the footer covers the bottom
  await waitFor( element( card ) ).toBeVisible( ).whileElement( by.id( "challenge-list" ) ).scroll( 300, "down", NaN, 0.5 );
};

describe( "a challenge", ( ) => {
  startAsNewUser( );

  it( "progresses with the observation that completes a mission, which also earns a badge", async ( ) => {
    await skipIntroduction( );
    await openMenuItem( "achievements" );
    await exists( by.id( "species-badge-empty" ) );
    await expect( element( by.id( "species-badge-earned" ) ) ).not.toExist( );

    await findChallenge( );
    await exists( startNow );
    await tap( card );
    await tap( by.text( "START THE CHALLENGE" ) );
    await seen( by.text( "0%" ) );
    await expect( element( completed ) ).not.toExist( );

    await openCamera( );
    await takePhoto( );
    // these slide in for 4 seconds, too short to catch them visible on CI
    await exists( by.text( "View badge" ) );
    await exists( by.text( "You found another species!" ) );

    await findChallenge( );
    await expect( element( startNow ) ).not.toExist( );
    await tap( card );
    await seen( by.text( "13%" ) );
    await exists( completed );

    await openMenuItem( "achievements" );
    await exists( by.id( "species-badge-earned" ) );
  } );
} );

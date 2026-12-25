import { by, element, expect } from "detox";

import { closeWelcome, openCamera, seen, startAsNewUser, takePhoto, tap } from "./journey";

describe( "a new user", ( ) => {
  startAsNewUser( );

  it( "goes through the introduction and the camera to a match", async ( ) => {
    for ( const page of ["Use Seek’s Camera to identify plants, animals, and fungi", "Learn about the organisms all around you"] ) {
      await seen( by.text( page ) );
      await element( by.text( page ) ).swipe( "left" );
    }
    await seen( by.text( "Earn badges for observing different types of species" ) );
    await tap( by.text( "CONTINUE" ) );
    await closeWelcome( );

    await openCamera( );
    await takePhoto( );

    await seen( by.text( "YOU OBSERVED A NEW SPECIES!" ) );
    // the mocked camera sees this species, and the example model finds it in the simulator's sample photo
    await expect( element( by.id( "taxonText" ) ) ).toHaveText( "Sempervivum tectorum" );
  } );
} );

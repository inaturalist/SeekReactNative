import { by, device, element } from "detox";
import * as byHand from "tests/fixtures/api/byHand";

import { sentTo } from "./fakeServer";
import { exists, openCamera, openMenuItem, relaunch, seen, skipIntroduction, startAsNewUser, takePhoto, tap } from "./journey";

const LATITUDE = 52.52;
const LONGITUDE = 13.4;
const { username, password } = byHand.oauthToken.sent.json;
const authorization = byHand.apiToken.body.api_token;

describe( "a post to iNaturalist", ( ) => {
  startAsNewUser( );

  it( "is sent after a login and counted on the home screen", async ( ) => {
    await device.setLocation( LATITUDE, LONGITUDE );
    await skipIntroduction( );
    await openMenuItem( "inat" );
    await tap( by.id( "log-in-with-inat" ) );
    await tap( by.id( "button" ).withDescendant( by.text( "LOG IN WITH INATURALIST" ) ) );
    await element( by.id( "username" ) ).typeText( username );
    await element( by.id( "password" ) ).typeText( password );
    // the first tap outside a field only closes the keyboard
    await tap( by.text( "PASSWORD" ) );
    await tap( by.text( "LOG IN" ) );
    await exists( by.text( "You’ve linked an iNaturalist account to Seek!" ) );
    // iOS offers to save the password, and its sheet goes with the app; the login stays
    await relaunch( );

    await openCamera( );
    await takePhoto( );
    await tap( by.id( "post-to-inat" ) );
    await tap( by.id( "submit-post" ) );
    await seen( by.text( "POSTING TO INATURALIST IN THE BACKGROUND" ) );
    await tap( by.text( "OK" ) );

    await openMenuItem( "home" );
    await seen( by.text( "1 observation uploaded!" ) );

    const observations = sentTo( "POST /observations" );
    const photos = sentTo( "POST /observation_photos" );
    // the post and the home screen both start uploads, but each is sent once
    expect( [observations.length, photos.length] ).toEqual( [1, 1] );
    const [[observation], [photo]] = [observations, photos];
    expect( JSON.parse( observation.body ) ).toMatchObject( { observation: {
      taxon_id: 51779,
      latitude: expect.closeTo( LATITUDE, 4 ),
      longitude: expect.closeTo( LONGITUDE, 4 ),
    } } );
    expect( [observation.authorization, photo.authorization] ).toEqual( [authorization, authorization] );
    // a JPEG starts with these bytes
    expect( photo.body ).toContain( "\u00FF\u00D8\u00FF" );
  } );
} );

import ImageResizer from "@bam.tech/react-native-image-resizer";

import * as jwtApi from "../../api/jwt";
import * as observationPhotosApi from "../../api/observationPhotos";
import * as observationsApi from "../../api/observations";
import type { ApiObservation } from "../../api/types";
import * as uploads from "../../localCollection/uploads";
import { checkForNumSuccessfulUploads, pendingUploads, saveUpload } from "../../localCollection/uploads";
import { uploadObservation } from "../../utility/uploadHelpers";
import { makeCoordinates } from "../factories";
import { failNextWrite } from "../helpers/localCollection";
import { fireEvent, renderApp, screen, waitFor } from "../helpers/renderApp";
import { signIn } from "../helpers/signIn";

const queueObservation = ( ) => saveUpload( {
  observed_on_string: "2024-05-01",
  taxon_id: null,
  geoprivacy: "open",
  captive_flag: false,
  place_guess: null,
  ...makeCoordinates( 1, 2 ),
  positional_accuracy: null,
  description: null,
  vision: true,
}, "file:///photo.jpg" );

const serverCreatesObservation = ( ) => jest.spyOn( observationsApi, "createObservation" )
  .mockResolvedValue( [{ id: 7 } as ApiObservation] );

const openHome = ( ) => renderApp( "Drawer", { screen: "Home" } );

beforeEach( async ( ) => {
  jest.spyOn( ImageResizer, "createResizedImage" )
    .mockResolvedValue( { path: "/resized.jpg", uri: "file:///resized.jpg", size: 1, name: "resized.jpg", width: 1, height: 1 } );
  await signIn( );
} );

describe( "The upload card on Home", ( ) => {
  it( "uploads the observations in the queue and says how many", async ( ) => {
    await queueObservation( );
    await queueObservation( );
    jest.spyOn( observationsApi, "createObservation" )
      .mockResolvedValueOnce( [{ id: 7 } as ApiObservation] )
      .mockResolvedValueOnce( [{ id: 8 } as ApiObservation] );
    let takePhotos = ( ) => {};
    jest.spyOn( observationPhotosApi, "createObservationPhoto" )
      .mockReturnValue( new Promise( ( resolve ) => { takePhotos = ( ) => resolve( {} ); } ) );
    openHome( );

    expect( await screen.findByText( "Uploading 2 observations" ) ).toBeVisible( );
    takePhotos( );
    expect( await screen.findByText( "2 observations uploaded!" ) ).toBeVisible( );
    expect( await pendingUploads( ) ).toEqual( [] );
  } );

  it( "sends only the photo again when the observation was already created", async ( ) => {
    await queueObservation( );
    const createObservation = serverCreatesObservation( );
    const createObservationPhoto = jest.spyOn( observationPhotosApi, "createObservationPhoto" )
      .mockRejectedValueOnce( new Error( "Network request failed" ) )
      .mockResolvedValue( {} );
    openHome( );

    expect( await screen.findByText( "No internet detected. Please try again later." ) ).toBeVisible( );
    expect( screen.getByText( "1 observation to upload" ) ).toBeVisible( );
    fireEvent.press( screen.getByText( "UPLOAD NOW" ) );

    expect( await screen.findByText( "1 observation uploaded!" ) ).toBeVisible( );
    expect( createObservation ).toHaveBeenCalledTimes( 1 );
    expect( createObservationPhoto ).toHaveBeenCalledTimes( 2 );
  } );

  it.each( [
    [
      { type: "downtime", numOfHours: 3 },
      "iNaturalist’s server is undergoing maintenance. Please try again in 3 hours.",
    ],
    [{ type: "timeout" }, "No internet detected. Please try again later."],
    [{ type: "login" }, /^Login token failed\. Please log in/],
  ] as const )( "says why the server gave no token: %j", async ( error, message ) => {
    await queueObservation( );
    jest.spyOn( jwtApi, "fetchJSONWebToken" ).mockResolvedValue( { status: "failed", error } );
    openHome( );

    expect( await screen.findByText( message ) ).toBeVisible( );
    expect( await pendingUploads( ) ).toHaveLength( 1 );
  } );

  it( "asks to log in again when the server doesn't know the user", async ( ) => {
    await queueObservation( );
    const createObservation = serverCreatesObservation( );
    jest.spyOn( jwtApi, "fetchJSONWebToken" ).mockResolvedValue( { status: "loaded", data: undefined } );
    openHome( );

    expect( await screen.findByText( /^Login token failed\. Please log in/ ) ).toBeVisible( );
    expect( createObservation ).not.toHaveBeenCalled( );
  } );

  it( "shows the server's reason when it refuses the observation", async ( ) => {
    await queueObservation( );
    jest.spyOn( observationsApi, "createObservation" ).mockRejectedValue( new Error( "Unprocessable" ) );
    openHome( );

    expect( await screen.findByText( "Upload failed. Error details: Unprocessable" ) ).toBeVisible( );
  } );

  it( "gives up on an observation whose photo is gone", async ( ) => {
    await queueObservation( );
    serverCreatesObservation( );
    jest.mocked( ImageResizer.createResizedImage ).mockRejectedValue( new Error( "No such file" ) );
    openHome( );

    expect( await screen.findByText( "Upload failed. Error details: Photo can no longer be accessed on device." ) )
      .toBeVisible( );
    await waitFor( async ( ) => expect( await pendingUploads( ) ).toEqual( [] ) );
  } );

  it( "offers to try again when the photo fails without a reason", async ( ) => {
    await queueObservation( );
    serverCreatesObservation( );
    jest.spyOn( observationPhotosApi, "createObservationPhoto" ).mockRejectedValue( new Error( ) );
    openHome( );

    expect( await screen.findByText( "UPLOAD NOW" ) ).toBeVisible( );
    expect( screen.getByText( /^Upload failed/ ) ).toBeVisible( );
  } );

  it( "joins an upload that posting already started", async ( ) => {
    const observation = await queueObservation( );
    const createObservation = serverCreatesObservation( );
    let takePhoto = ( ) => {};
    const createObservationPhoto = jest.spyOn( observationPhotosApi, "createObservationPhoto" )
      .mockReturnValue( new Promise( ( resolve ) => { takePhoto = ( ) => resolve( {} ); } ) );
    void uploadObservation( observation );
    openHome( );

    expect( await screen.findByText( "Uploading 1 observation" ) ).toBeVisible( );
    takePhoto( );
    expect( await screen.findByText( "1 observation uploaded!" ) ).toBeVisible( );
    expect( createObservation ).toHaveBeenCalledTimes( 1 );
    expect( createObservationPhoto ).toHaveBeenCalledTimes( 1 );
  } );

  it( "finishes an upload later when the phone could not save that it was done", async ( ) => {
    const observation = await queueObservation( );
    const createObservation = serverCreatesObservation( );
    jest.spyOn( observationPhotosApi, "createObservationPhoto" )
      .mockImplementationOnce( async ( ) => {
        failNextWrite( );
        return {};
      } )
      .mockResolvedValue( {} );
    await uploadObservation( observation );
    const [stillPending] = await pendingUploads( );
    expect( stillPending.uuid ).toBe( observation.uuid );

    openHome( );

    expect( await screen.findByText( "1 observation uploaded!" ) ).toBeVisible( );
    expect( await pendingUploads( ) ).toEqual( [] );
    expect( createObservation ).toHaveBeenCalledTimes( 1 );
  } );

  it( "tells about uploads that finish one after the other, then uploads the next one", async ( ) => {
    jest.spyOn( observationsApi, "createObservation" )
      .mockResolvedValueOnce( [{ id: 7 } as ApiObservation] )
      .mockResolvedValueOnce( [{ id: 8 } as ApiObservation] )
      .mockResolvedValueOnce( [{ id: 9 } as ApiObservation] );
    jest.spyOn( observationPhotosApi, "createObservationPhoto" ).mockResolvedValue( {} );
    const leaveHome = async ( ) => {
      fireEvent.press( screen.getByTestId( "side-menu-about" ) );
      await waitFor( ( ) => expect( screen.queryByText( "1 observation uploaded!" ) ).not.toBeVisible( ) );
    };
    const returnHome = async ( ) => {
      fireEvent.press( screen.getByTestId( "side-menu-home" ) );
      // a new upload replaces the card
      await waitFor( ( ) => expect( screen.getByText( "1 observation uploaded!" ) ).toBeVisible( ) );
    };

    await uploadObservation( await queueObservation( ) );
    openHome( );
    expect( await screen.findByText( "1 observation uploaded!" ) ).toBeVisible( );
    await waitFor( async ( ) => expect( await checkForNumSuccessfulUploads( ) ).toBe( 0 ) );

    await leaveHome( );
    await uploadObservation( await queueObservation( ) );
    await returnHome( );
    await waitFor( async ( ) => expect( await checkForNumSuccessfulUploads( ) ).toBe( 0 ) );

    await leaveHome( );
    await queueObservation( );
    await returnHome( );
    await waitFor( async ( ) => expect( await pendingUploads( ) ).toEqual( [] ) );
  } );

  // Home counts the uploads, then the card reads which ones to follow. This finishes one in between.
  const finishBeforeCardReads = ( finish: ( ) => Promise<unknown> ) => {
    const readUploads = pendingUploads;
    const read = jest.spyOn( uploads, "pendingUploads" );
    read.mockImplementationOnce( readUploads ).mockImplementationOnce( async ( ) => {
      await finish( );
      return readUploads( );
    } );
    return read;
  };

  it( "says that an upload is done when it finishes just before the card follows it", async ( ) => {
    const observation = await queueObservation( );
    serverCreatesObservation( );
    jest.spyOn( observationPhotosApi, "createObservationPhoto" ).mockResolvedValue( {} );
    finishBeforeCardReads( ( ) => uploadObservation( observation ) );
    openHome( );

    expect( await screen.findByText( "1 observation uploaded!" ) ).toBeVisible( );
    expect( screen.queryByText( /^Uploading/ ) ).not.toBeOnTheScreen( );
    await waitFor( async ( ) => expect( await checkForNumSuccessfulUploads( ) ).toBe( 0 ) );
  } );

  it( "goes away when the last upload is given up just before the card follows it", async ( ) => {
    const observation = await queueObservation( );
    serverCreatesObservation( );
    jest.mocked( ImageResizer.createResizedImage ).mockRejectedValue( new Error( "No such file" ) );
    const read = finishBeforeCardReads( ( ) => uploadObservation( observation ) );
    openHome( );

    await waitFor( ( ) => expect( read.mock.calls.length ).toBeGreaterThanOrEqual( 2 ) );
    await waitFor( ( ) => expect( screen.queryByText( /^Uploading/ ) ).not.toBeOnTheScreen( ) );
    expect( await pendingUploads( ) ).toEqual( [] );
  } );
} );

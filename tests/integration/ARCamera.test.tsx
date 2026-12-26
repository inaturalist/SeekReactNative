import ImageResizer from "@bam.tech/react-native-image-resizer";
import { read } from "@lodev09/react-native-exify";
import { CameraRoll } from "@react-native-camera-roll/camera-roll";
import * as ImagePicker from "react-native-image-picker";
import type { CameraPhotoOutput, CameraProps, PhotoFile } from "react-native-vision-camera";
import * as visionCamera from "react-native-vision-camera";
import { getPredictionsForImage } from "vision-camera-plugin-inatvision";

import { observations } from "../../localCollection/observations";
import { makeObservation, makeTaxon } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { act, fireEvent, renderApp, screen, waitFor } from "../helpers/renderApp";

const TAKE_PHOTO = "takePhotoButton";
const capturePhotoToFile = jest.fn<
  ReturnType<CameraPhotoOutput["capturePhotoToFile"]>,
  Parameters<CameraPhotoOutput["capturePhotoToFile"]>
>( );

const openCamera = async ( ) => {
  renderApp( "Camera" );
  await screen.findByTestId( TAKE_PHOTO );
};

const cameraProps = ( ) => screen.UNSAFE_getByType( visionCamera.Camera ).props as CameraProps;

beforeEach( ( ) => {
  capturePhotoToFile.mockReset( ).mockImplementation( async ( _settings, callbacks ) => {
    callbacks.onDidCapturePhoto?.( );
    return { filePath: "file:///photo.jpg" } as PhotoFile;
  } );
  jest.spyOn( visionCamera, "usePhotoOutput" )
    .mockReturnValue( { capturePhotoToFile } as Partial<CameraPhotoOutput> as CameraPhotoOutput );
} );

describe( "The AR camera", ( ) => {
  it( "asks for camera permission and says why it needs it when the user refuses", async ( ) => {
    const requestPermission = jest.fn( async ( ) => false );
    jest.spyOn( visionCamera, "useCameraPermission" ).mockReturnValue( {
      status: "denied", hasPermission: false, canRequestPermission: false, requestPermission,
    } );
    renderApp( "Camera" );

    expect( await screen.findByText( /^We need access to the camera/ ) ).toBeVisible( );
    expect( screen.getByText( "PLEASE ENABLE PERMISSIONS IN SETTINGS" ) ).toBeVisible( );
    expect( screen.queryByTestId( TAKE_PHOTO ) ).toBeNull( );
    expect( requestPermission ).toHaveBeenCalled( );
  } );

  it( "takes no photo before the camera has started", async ( ) => {
    // no frame reaches the classifier
    jest.spyOn( visionCamera, "useFrameOutput" ).mockReturnValue( {} as ReturnType<typeof visionCamera.useFrameOutput> );
    await openCamera( );
    fireEvent.press( screen.getByTestId( TAKE_PHOTO ) );

    expect( screen.getByTestId( TAKE_PHOTO ) ).toBeDisabled( );
    expect( capturePhotoToFile ).not.toHaveBeenCalled( );
  } );

  it( "shows the camera's error", async ( ) => {
    await openCamera( );
    act( ( ) => cameraProps( ).onError?.( new Error( "Session died" ) ) );

    expect( await screen.findByText( /^Sorry, we weren't able to load the camera\s+Session died$/ ) ).toBeVisible( );
    expect( screen.queryByTestId( TAKE_PHOTO ) ).toBeNull( );
  } );

  it( "says so when the photo can't be taken", async ( ) => {
    capturePhotoToFile.mockReset( ).mockRejectedValue( new Error( "Shutter stuck" ) );
    await openCamera( );
    await screen.findByText( "Sempervivum tectorum" );
    fireEvent.press( screen.getByTestId( TAKE_PHOTO ) );

    expect( await screen.findByText( /^Sorry, we weren't able to capture your photo\s+Error: Shutter stuck$/ ) )
      .toBeVisible( );
  } );

  it( "shows what it sees, and matches the photo to it", async ( ) => {
    await openCamera( );
    expect( await screen.findByText( "Sempervivum tectorum" ) ).toBeVisible( );
    fireEvent.press( screen.getByTestId( TAKE_PHOTO ) );

    expect( await screen.findByTestId( "taxonText" ) ).toBeVisible( );
    expect( CameraRoll.save ).toHaveBeenCalledWith( "file:///photo.jpg", {} );
  } );

  it( "pauses behind the photo gallery and goes on when the user picks nothing", async ( ) => {
    let closeGallery = ( ) => {};
    jest.spyOn( ImagePicker, "launchImageLibrary" )
      .mockReturnValue( new Promise( ( resolve ) => { closeGallery = ( ) => resolve( { didCancel: true } ); } ) );
    await openCamera( );
    expect( cameraProps( ).isActive ).toBe( true );
    fireEvent.press( screen.getByLabelText( "Open photo gallery" ) );

    expect( cameraProps( ).isActive ).toBe( false );
    closeGallery( );
    await waitFor( ( ) => expect( cameraProps( ).isActive ).toBe( true ) );
  } );

  it( "knows a species it has seen, also when it doesn't know the date", async ( ) => {
    await seedLocalCollection( { observations: [makeObservation( { taxon: makeTaxon( { id: 54779 } ), date: null } )] } );
    jest.spyOn( ImagePicker, "launchImageLibrary" ).mockResolvedValue( { assets: [{ uri: "file:///gallery/oak.jpg" }] } );
    jest.mocked( read ).mockResolvedValueOnce( {} );
    jest.mocked( getPredictionsForImage ).mockResolvedValueOnce( {
      predictions: [{ name: "Quercus alba", taxon_id: 54779, rank_level: 10, combined_score: 90, ancestor_ids: [47126, 54779] }],
    } as never );
    await openCamera( );
    fireEvent.press( screen.getByLabelText( "Open photo gallery" ) );

    expect( await screen.findByText( "YOU RESIGHTED A SPECIES!" ) ).toBeVisible( );
    expect( screen.queryByText( /You first observed it on/ ) ).toBeNull( );
  } );

  it( "replaces the photo of a resighted species once, also when tapped twice", async ( ) => {
    await seedLocalCollection( { observations: [makeObservation( { taxon: makeTaxon( { id: 54779 } ) } )] } );
    jest.spyOn( ImagePicker, "launchImageLibrary" ).mockResolvedValue( { assets: [{ uri: "file:///gallery/oak.jpg" }] } );
    jest.mocked( read ).mockResolvedValueOnce( {} );
    jest.mocked( getPredictionsForImage ).mockResolvedValueOnce( {
      predictions: [{ name: "Quercus alba", taxon_id: 54779, rank_level: 10, combined_score: 90, ancestor_ids: [47126, 54779] }],
    } as never );
    await openCamera( );
    fireEvent.press( screen.getByLabelText( "Open photo gallery" ) );
    const newPhoto = await screen.findByTestId( "replacePhoto" );
    jest.mocked( ImageResizer.createResizedImage ).mockClear( );

    fireEvent.press( newPhoto );
    fireEvent.press( newPhoto );

    await waitFor( async ( ) => {
      const [observation] = await observations( );
      expect( observation.taxon?.defaultPhoto?.mediumUrl ).toBe( "file:///gallery/oak.jpg" );
    } );
    expect( ImageResizer.createResizedImage ).toHaveBeenCalledTimes( 1 );
  } );

  it( "matches a gallery photo whose EXIF can't be read", async ( ) => {
    jest.spyOn( ImagePicker, "launchImageLibrary" ).mockResolvedValue( { assets: [{ uri: "file:///gallery/oak.jpg" }] } );
    jest.mocked( read ).mockRejectedValueOnce( new Error( "Not a photo" ) );
    jest.mocked( getPredictionsForImage ).mockResolvedValueOnce( {
      predictions: [{ name: "Quercus alba", taxon_id: 54779, rank_level: 10, combined_score: 90, ancestor_ids: [47126, 54779] }],
    } as never );
    await openCamera( );
    fireEvent.press( screen.getByLabelText( "Open photo gallery" ) );

    expect( await screen.findByText( "Learn more about this species here:" ) ).toBeVisible( );
  } );

  it( "says that a new species in a gallery photo from the equator was added to the observations", async ( ) => {
    jest.spyOn( ImagePicker, "launchImageLibrary" )
      .mockResolvedValue( { assets: [{ uri: "file:///gallery/oak.jpg" }] } );
    jest.mocked( read ).mockResolvedValueOnce( { GPSLatitude: 0, GPSLongitude: 32.5 } );
    jest.mocked( getPredictionsForImage ).mockResolvedValueOnce( {
      predictions: [{ name: "Quercus alba", taxon_id: 54779, rank_level: 10, combined_score: 90, ancestor_ids: [47126, 54779] }],
    } as never );
    await openCamera( );
    fireEvent.press( screen.getByLabelText( "Open photo gallery" ) );

    expect( await screen.findByText( /^It’s been added to your observations/ ) ).toBeVisible( );
  } );
} );

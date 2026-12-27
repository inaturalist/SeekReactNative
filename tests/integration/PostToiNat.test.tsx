import type { ExifTags } from "@lodev09/react-native-exify";
import { read } from "@lodev09/react-native-exify";
import { Alert } from "react-native";
import * as ImagePicker from "react-native-image-picker";
import { getPredictionsForImage } from "vision-camera-plugin-inatvision";

import * as observationsApi from "../../api/observations";
import * as taxaApi from "../../api/taxa";
import type { ApiTaxon } from "../../api/types";
import i18n from "../../i18n";
import { act, fireEvent, imageSources, renderApp, screen, waitFor, within } from "../helpers/renderApp";
import { signIn } from "../helpers/signIn";

const photo = "file:///gallery/oak.jpg";

const oak = {
  name: "Quercus alba",
  taxon_id: 54779,
  rank: "species",
  rank_level: 10,
  combined_score: 96,
  ancestor_ids: [47126, 54779],
};

const maple: ApiTaxon = {
  ancestor_ids: [],
  default_photo: null,
  iconic_taxon_id: 47126,
  iconic_taxon_name: "Plantae",
  id: 48098,
  is_active: true,
  name: "Acer rubrum",
  observations_count: 42,
  preferred_common_name: "red maple",
  rank: "species",
  rank_level: 10,
};

// picks a photo that the vision model says is an oak, and goes on to post it
const openPostScreen = async ( exif: ExifTags = {} ) => {
  jest.spyOn( ImagePicker, "launchImageLibrary" ).mockResolvedValue( { assets: [{ uri: photo }] } );
  jest.mocked( read ).mockResolvedValue( {
    DateTimeOriginal: "2024:06:01 12:00:00", GPSLatitude: 37.5, GPSLongitude: 122.5, GPSLongitudeRef: "W", ...exif,
  } );
  jest.mocked( getPredictionsForImage )
    .mockResolvedValue( { predictions: [oak], commonAncestor: undefined } as never );
  await signIn();
  renderApp( "Camera" );

  fireEvent.press( await screen.findByLabelText( "Open photo gallery" ) );
  fireEvent.press( await screen.findByText( "POST TO INATURALIST" ) );
  // the screen fades in
  await waitFor( () => expect( screen.getByPlaceholderText( "Add notes here" ) ).toBeVisible() );
};

const picker = () => screen.getByTestId( "select-species-container" );
const openSpeciesPicker = async () => {
  // without a common name the card shows the scientific name on both lines
  fireEvent.press( screen.getAllByText( "Quercus alba" ).at( -1 )! );
  expect( await screen.findByText( "WHAT DID YOU SEE?" ) ).toBeVisible();
};

describe( "Post to iNaturalist", () => {
  it( "offers Seek's identification and the major taxa to choose from", async () => {
    await openPostScreen();
    await openSpeciesPicker();

    expect( within( picker() ).getByText( "SEEK'S IDENTIFICATION" ) ).toBeVisible();
    expect( within( picker() ).getAllByText( "Quercus alba" )[0] ).toBeVisible();
    // at the top of the screen and on Seek's identification
    expect( imageSources( picker() ).filter( source => ( source as { uri?: string } | undefined )?.uri === photo ) ).toHaveLength( 2 );
    expect( within( picker() ).getByText( "MAJOR TAXA" ) ).toBeVisible();
    expect( within( picker() ).getByText( "Plants" ) ).toBeVisible();
    expect( within( picker() ).getByText( "Plantae" ) ).toBeVisible();
  } );

  it( "posts the species the user searched for instead", async () => {
    const autocompleteTaxa = jest.spyOn( taxaApi, "autocompleteTaxa" )
      .mockResolvedValue( { page: 1, per_page: 5, results: [maple], total_results: 1 } );
    // the upload stops here
    const createObservation = jest.spyOn( observationsApi, "createObservation" ).mockReturnValue( new Promise( () => {} ) );
    await openPostScreen();
    await openSpeciesPicker();

    fireEvent.changeText( screen.getByPlaceholderText( "Look up a species by name" ), "maple" );
    fireEvent.press( await screen.findByText( "Red Maple" ) );

    expect( autocompleteTaxa ).toHaveBeenCalledWith( expect.objectContaining( { q: "maple" } ) );
    await waitFor( () => expect( screen.queryByTestId( "select-species-container" ) ).not.toBeOnTheScreen() );
    expect( screen.getByText( "Acer rubrum" ) ).toBeVisible();
    fireEvent.press( screen.getAllByText( "POST TO INATURALIST" ).at( -1 )! );

    // the community has to know that this is not the vision model's identification
    await waitFor( () => expect( createObservation ).toHaveBeenCalledWith(
      expect.objectContaining( { observation: expect.objectContaining( {
        taxon_id: maple.id,
        owners_identification_from_vision_requested: false,
      } ) as unknown } ),
      expect.anything()
    ) );
  } );

  it( "posts a photo taken on the equator", async () => {
    const createObservation = jest.spyOn( observationsApi, "createObservation" ).mockReturnValue( new Promise( () => {} ) );
    await openPostScreen( { GPSLatitude: 0, GPSLatitudeRef: "S", GPSLongitude: 32.5, GPSLongitudeRef: "E" } );

    fireEvent.press( screen.getAllByText( "POST TO INATURALIST" ).at( -1 )! );

    await waitFor( () => expect( createObservation ).toHaveBeenCalledWith(
      expect.objectContaining( { observation: expect.objectContaining( { latitude: 0, longitude: 32.5 } ) as unknown } ),
      expect.anything()
    ) );
  } );

  it( "asks for a location when the camera had none and wrote 0, 0", async () => {
    const alert = jest.spyOn( Alert, "alert" );
    await openPostScreen( { GPSLatitude: 0, GPSLongitude: 0 } );

    fireEvent.press( screen.getAllByText( "POST TO INATURALIST" ).at( -1 )! );

    expect( alert ).toHaveBeenCalledWith( i18n.t( "posting.error_title_no_location" ), expect.anything() );
  } );

  it.each( [
    ["the date in the photo", { DateTimeOriginal: "2018:03:30 21:14:00", DateTime: "2020:01:01 10:00:00" }],
    ["the other date in the photo when the first is malformed", { DateTimeOriginal: "0000:00:00 00:00:00", DateTime: "2018:03:30 21:14:00" }],
  ] )( "posts %s", async ( _case, exif ) => {
    const createObservation = jest.spyOn( observationsApi, "createObservation" ).mockReturnValue( new Promise( () => {} ) );
    await openPostScreen( exif );

    fireEvent.press( screen.getAllByText( "POST TO INATURALIST" ).at( -1 )! );

    await waitFor( () => expect( createObservation ).toHaveBeenCalledWith(
      expect.objectContaining( { observation: expect.objectContaining( {
        observed_on_string: expect.stringContaining( "Mar 30 2018" ) as unknown,
      } ) as unknown } ),
      expect.anything()
    ) );
  } );

  // photos are read in UTC here, where the first of these is timestamp 0
  it.each( [
    ["1970:01:01 00:00:00", "Jan 01 1970"],
    ["1969:12:31 16:00:00", "Dec 31 1969"],
  ] )( "posts a photo dated %s", async ( DateTimeOriginal, posted ) => {
    const createObservation = jest.spyOn( observationsApi, "createObservation" ).mockReturnValue( new Promise( () => {} ) );
    await openPostScreen( { DateTimeOriginal } );

    fireEvent.press( screen.getAllByText( "POST TO INATURALIST" ).at( -1 )! );

    await waitFor( () => expect( createObservation ).toHaveBeenCalledWith(
      expect.objectContaining( { observation: expect.objectContaining( {
        observed_on_string: expect.stringContaining( posted ) as unknown,
      } ) as unknown } ),
      expect.anything()
    ) );
  } );

  it.each( [
    ["no date", undefined],
    ["a blank date", ""],
    ["a malformed date", "0000:00:00 00:00:00"],
  ] )( "asks for a date when the photo has %s", async ( _case, DateTimeOriginal ) => {
    const alert = jest.spyOn( Alert, "alert" );
    await openPostScreen( { DateTimeOriginal } );

    expect( screen.queryByText( /19(69|70)/ ) ).not.toBeOnTheScreen();
    fireEvent.press( screen.getAllByText( "POST TO INATURALIST" ).at( -1 )! );

    expect( alert ).toHaveBeenCalledWith( i18n.t( "posting.error_title_no_date" ), expect.anything() );
  } );

  it( "keeps the species it found when a later search fails", async () => {
    const autocompleteTaxa = jest.spyOn( taxaApi, "autocompleteTaxa" )
      .mockResolvedValueOnce( { page: 1, per_page: 5, results: [maple], total_results: 1 } )
      .mockRejectedValue( new Error( "Network request failed" ) );
    await openPostScreen();
    await openSpeciesPicker();

    fireEvent.changeText( screen.getByPlaceholderText( "Look up a species by name" ), "maple" );
    await screen.findByText( "Red Maple" );
    fireEvent.changeText( screen.getByPlaceholderText( "Look up a species by name" ), "maple tree" );

    await waitFor( () => expect( autocompleteTaxa ).toHaveBeenCalledTimes( 2 ) );
    await act( async () => { await Promise.resolve(); } );
    expect( screen.getByText( "Red Maple" ) ).toBeVisible();
  } );
} );

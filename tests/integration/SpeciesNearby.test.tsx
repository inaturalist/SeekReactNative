import { read } from "@lodev09/react-native-exify";
import { ActivityIndicator } from "react-native";
import Geolocation from "react-native-geolocation-service";
import * as ImagePicker from "react-native-image-picker";
import { getPredictionsForImage } from "vision-camera-plugin-inatvision";

import * as taxaApi from "../../api/taxa";
import icons from "../../assets/icons";
import type { NearbyTaxon } from "../../types/domain";
import { makeObservation, makeTaxon } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { act, fireEvent, imageSources, renderApp, screen, waitFor } from "../helpers/renderApp";
import { setToday } from "../helpers/setToday";

const makeNearbyTaxon = ( id: number, name: string ): NearbyTaxon => ( {
  id,
  name,
  iconic_taxon_id: 3,
  default_photo: { medium_url: `https://example.org/${id}.jpg`, license_code: "cc-by" },
  taxonPhotos: [],
  taxon_photos: [],
} );

type Answer = Awaited<ReturnType<typeof taxaApi.fetchSpeciesNearby>>;

// the server takes its time: the first request waits until the test answers it
const answerFirstRequestLater = () => {
  let answer: ( taxa: Answer ) => void = () => {};
  const fetchSpeciesNearby = jest.spyOn( taxaApi, "fetchSpeciesNearby" )
    .mockReturnValueOnce( new Promise( ( resolve ) => { answer = resolve; } ) );
  return { fetchSpeciesNearby, answer: ( taxa: Answer ) => answer( taxa ) };
};

// one time each, because this mock keeps what a test gives it
const denyLocation = ( times: number ) => {
  const getCurrentPosition = jest.spyOn( Geolocation, "getCurrentPosition" );
  for ( let i = 0; i < times; i += 1 ) {
    getCurrentPosition.mockImplementationOnce( ( _success, fail ) => fail?.( { code: 1, message: "denied" } ) );
  }
  return getCurrentPosition;
};

const loadingWheels = () => screen.UNSAFE_queryAllByType( ActivityIndicator );

const vultureNearby = () => ( { status: "loaded", data: [makeNearbyTaxon( 5305, "Cathartes aura" )] } as const satisfies Answer );
const vulture = () => screen.findByRole( "button", { name: "Cathartes aura" } );

describe( "Species nearby", () => {
  it( "shows each species near the user with its photo, by common name when it has one", async () => {
    const hawk = makeTaxon( { id: 5212, name: "Buteo jamaicensis", preferredCommonName: "Red-tailed Hawk" } );
    // also brings the hawk's common name into the local collection
    await seedLocalCollection( { observations: [makeObservation( { taxon: hawk } )] } );
    const fetchSpeciesNearby = jest.spyOn( taxaApi, "fetchSpeciesNearby" )
      .mockResolvedValue( {
        status: "loaded",
        data: [makeNearbyTaxon( 5212, "Buteo jamaicensis" ), makeNearbyTaxon( 5305, "Cathartes aura" )],
      } );
    renderApp( "Drawer", { screen: "Home" } );

    // the hawk is in the user's observations, so it is checked off
    await waitFor( () => expect( imageSources( screen.getByRole( "button", { name: "Red-tailed Hawk" } ) ) )
      .toEqual( [{ uri: "https://example.org/5212.jpg" }, icons.speciesObserved] ) );
    expect( screen.queryByText( "Buteo jamaicensis" ) ).not.toBeOnTheScreen();
    expect( imageSources( screen.getByRole( "button", { name: "Cathartes aura" } ) ) )
      .toEqual( [{ uri: "https://example.org/5305.jpg" }] );
    // the device is at 42.42, 42.42
    expect( fetchSpeciesNearby ).toHaveBeenCalledWith( expect.objectContaining( { lat: 42.42, lng: 42.42 } ) );
  } );

  it( "shows a loading wheel until the server answers, and a hint when there are no species", async () => {
    const { fetchSpeciesNearby, answer } = answerFirstRequestLater();
    renderApp( "Drawer", { screen: "Home" } );

    await waitFor( () => expect( fetchSpeciesNearby ).toHaveBeenCalled() );
    expect( loadingWheels() ).toHaveLength( 1 );

    answer( { status: "loaded", data: [] } );
    expect( await screen.findByText( /there haven’t been many species observed nearby/ ) ).toBeVisible();
    expect( loadingWheels() ).toHaveLength( 0 );
  } );

  it( "says when the server is down", async () => {
    jest.spyOn( taxaApi, "fetchSpeciesNearby" )
      .mockResolvedValue( { status: "failed", error: { type: "downtime" } } );
    renderApp( "Drawer", { screen: "Home" } );

    expect( await screen.findByText( /server is undergoing maintenance/ ) ).toBeVisible();
  } );

  it( "loads the species on tap once the user is back online", async () => {
    jest.spyOn( taxaApi, "fetchSpeciesNearby" )
      .mockResolvedValueOnce( { status: "failed", error: { type: "offline" } } )
      .mockResolvedValue( vultureNearby() );
    renderApp( "Drawer", { screen: "Home" } );

    fireEvent.press( await screen.findByText( /We need the Internet to generate nearby species/ ) );

    expect( await vulture() ).toBeVisible();
  } );

  it( "asks for the location when the device does not give it", async () => {
    denyLocation( 2 );
    renderApp( "Drawer", { screen: "Home" } );

    expect( await screen.findByText( /Species nearby requires your location/ ) ).toBeVisible();
    expect( screen.getByText( "CHOOSE LOCATION ON MAP" ) ).toBeVisible();
  } );

  it( "asks the device for its location a second time by itself", async () => {
    jest.spyOn( taxaApi, "fetchSpeciesNearby" ).mockResolvedValue( vultureNearby() );
    denyLocation( 1 );
    renderApp( "Drawer", { screen: "Home" } );

    expect( await vulture() ).toBeVisible();
  } );

  it( "asks for the location again when the user picks a taxon without one", async () => {
    jest.spyOn( taxaApi, "fetchSpeciesNearby" ).mockResolvedValue( vultureNearby() );
    denyLocation( 2 );
    renderApp( "Drawer", { screen: "Home" } );
    // opens the picker before the location fails
    fireEvent.press( screen.getByText( "ALL SPECIES" ) );
    const picker = screen.getByTestId( "ios_picker" );
    await screen.findByText( /Species nearby requires your location/ );

    fireEvent( picker, "valueChange", "birds", 7 );

    expect( await vulture() ).toBeVisible();
  } );

  it( "tries again when the user comes back to Home after a failure", async () => {
    jest.spyOn( taxaApi, "fetchSpeciesNearby" )
      .mockResolvedValueOnce( { status: "failed", error: { type: "downtime" } } )
      .mockResolvedValue( vultureNearby() );
    renderApp( "Drawer", { screen: "Home" } );
    await screen.findByText( /server is undergoing maintenance/ );

    fireEvent.press( screen.getByTestId( "openCameraButton" ) );
    fireEvent.press( await screen.findByLabelText( "Go back to previous screen" ) );

    expect( await vulture() ).toBeVisible();
  } );

  it( "shows the species of the taxon picked last, also when an earlier answer comes later", async () => {
    const { fetchSpeciesNearby, answer: answerAll } = answerFirstRequestLater();
    fetchSpeciesNearby.mockResolvedValue( vultureNearby() );
    renderApp( "Drawer", { screen: "Home" } );
    await waitFor( () => expect( fetchSpeciesNearby ).toHaveBeenCalledTimes( 1 ) );

    fireEvent.press( screen.getByText( "ALL SPECIES" ) );
    fireEvent( screen.getByTestId( "ios_picker" ), "valueChange", "birds", 7 );
    expect( await vulture() ).toBeVisible();
    await act( async () => {
      answerAll( { status: "loaded", data: [makeNearbyTaxon( 47851, "Quercus" )] } );
      await Promise.resolve();
    } );

    expect( screen.queryByRole( "button", { name: "Quercus" } ) ).not.toBeOnTheScreen();
    expect( screen.getByRole( "button", { name: "Cathartes aura" } ) ).toBeVisible();
  } );

  describe( "in a challenge", () => {
    const openChallenge = async () => {
      setToday( "2019-04-15" );
      renderApp( "Drawer", { screen: "Challenges" } );
      fireEvent.press( await screen.findByText( "START NOW" ) );
      fireEvent.press( await screen.findByText( "Tap to load species nearby" ) );
    };

    it( "shows the species the user can still find", async () => {
      jest.spyOn( taxaApi, "fetchSpeciesNearby" )
        .mockResolvedValue( vultureNearby() );
      await openChallenge();

      expect( await vulture() ).toBeVisible();
    } );

    it( "says when there are none", async () => {
      await openChallenge();

      expect( await screen.findByText( /We found no species nearby in this challenge/ ) ).toBeVisible();
    } );

    it( "says when they could not be loaded", async () => {
      jest.spyOn( taxaApi, "fetchSpeciesNearby" ).mockResolvedValue( { status: "failed", error: { type: "offline" } } );
      await openChallenge();

      expect( await screen.findByText( "We need the Internet to generate nearby species." ) ).toBeVisible();
    } );
  } );

  describe( "after a match with a common ancestor", () => {
    const openMatch = async () => {
      jest.spyOn( ImagePicker, "launchImageLibrary" )
        .mockResolvedValue( { assets: [{ uri: "file:///gallery/oak.jpg", timestamp: "2024-06-01T12:00:00Z" }] } );
      jest.mocked( read ).mockResolvedValue( { GPSLatitude: 37.5, GPSLongitude: 122.5, GPSLongitudeRef: "W" } );
      jest.mocked( getPredictionsForImage ).mockResolvedValue( {
        predictions: [{ name: "Quercus", taxon_id: 47851, rank_level: 20, combined_score: 90, ancestor_ids: [47126, 47851] }],
      } as never );
      renderApp( "Camera" );
      fireEvent.press( await screen.findByLabelText( "Open photo gallery" ) );
      return screen.findByText( "Tap to load species nearby" );
    };

    it( "shows the species in that taxon", async () => {
      const fetchSpeciesNearby = jest.spyOn( taxaApi, "fetchSpeciesNearby" )
        .mockResolvedValue( { status: "loaded", data: [makeNearbyTaxon( 54779, "Quercus alba" )] } );
      fireEvent.press( await openMatch() );

      expect( await screen.findByRole( "button", { name: "Quercus alba" } ) ).toBeVisible();
      expect( fetchSpeciesNearby ).toHaveBeenCalledWith( { lat: 37.5, lng: -122.5, taxon_id: 47851 } );
    } );

    it( "says there are none when they could not be loaded", async () => {
      jest.spyOn( taxaApi, "fetchSpeciesNearby" ).mockResolvedValue( { status: "failed", error: { type: "offline" } } );
      fireEvent.press( await openMatch() );

      expect( await screen.findByText( "Looks like there haven’t been many species observed nearby in this taxon! Try taking another photo or posting it to iNaturalist." ) ).toBeVisible();
    } );
  } );
} );

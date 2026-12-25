import { exists } from "@dr.pogodin/react-native-fs";
import Clipboard from "@react-native-clipboard/clipboard";
import { ActivityIndicator, Dimensions } from "react-native";
import Geolocation from "react-native-geolocation-service";
import MapView from "react-native-maps";

import * as identificationsApi from "../../api/identifications";
import * as observationsApi from "../../api/observations";
import * as taxaApi from "../../api/taxa";
import type { ApiPhoto, ApiResponse, ApiTaxon, ApiTaxonDetails } from "../../api/types";
import { makeObservation, makeTaxon } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { act, fireEvent, imageSources, renderApp, screen, waitFor } from "../helpers/renderApp";

const oak = makeTaxon( {
  name: "Quercus alba",
  preferredCommonName: "White Oak",
  defaultPhoto: { mediumUrl: "file:///my-oak.jpg", backupUri: null, lastUpdated: null },
} );

const makePhoto = ( overrides: Partial<ApiPhoto> ): ApiPhoto => ( {
  attribution: "",
  id: 1,
  license_code: null,
  medium_url: "",
  original_dimensions: null,
  url: "",
  ...overrides,
} );

const apiOak: ApiTaxon = {
  ancestor_ids: [],
  default_photo: null,
  iconic_taxon_id: oak.iconicTaxonId,
  iconic_taxon_name: "Plantae",
  id: oak.id,
  is_active: true,
  name: oak.name,
  observations_count: 42,
  rank: "species",
  rank_level: 10,
};

const oakDetails: ApiTaxonDetails = {
  ...apiOak,
  ancestors: [],
  current_synonymous_taxon_ids: null,
  taxon_photos: [
    makePhoto( {
      attribution: "(c) Craig K. Hunt, some rights reserved (CC BY-NC-ND), uploaded by Craig K. Hunt",
      license_code: "cc-by-nc-nd",
      medium_url: "https://example.org/hunt.jpg",
    } ),
    makePhoto( {
      attribution: "(c) Gary McDonald, all rights reserved, uploaded by Gary McDonald",
      medium_url: "https://example.org/mcdonald.jpg",
    } ),
  ].map( ( photo ) => ( { photo, taxon: apiOak } ) ),
  wikipedia_summary: null,
  wikipedia_url: null,
};

const serverHasOak = () => jest.spyOn( taxaApi, "fetchTaxon" )
  .mockResolvedValue( { page: 1, per_page: 1, results: [oakDetails], total_results: 1 } );

const openSeenOak = async ( location: { latitude: number | null; longitude: number | null } ) => {
  await seedLocalCollection( { observations: [makeObservation( { taxon: oak, ...location } )] } );
  renderApp( "Drawer", { screen: "Observations" } );
  fireEvent.press( await screen.findByText( "White Oak" ) );
};

const openUnseenOak = async () => {
  jest.spyOn( taxaApi, "fetchSpeciesNearby" ).mockResolvedValue( { status: "loaded", data: [{
    id: oak.id,
    name: oak.name,
    iconic_taxon_id: oak.iconicTaxonId,
    default_photo: { medium_url: "https://example.org/oak.jpg", license_code: "cc-by" },
    taxonPhotos: [],
    taxon_photos: [],
  }] } );
  renderApp( "Drawer", { screen: "Home" } );
  fireEvent.press( await screen.findByRole( "button", { name: "Quercus alba" } ) );
};

describe( "Species", () => {
  beforeEach( serverHasOak );

  it( "copies the scientific name on tap", async () => {
    await openSeenOak( { latitude: 37.5, longitude: -122.5 } );

    await screen.findByText( "TAXONOMY" );
    // the card on the previous screen, and in the taxonomy, have it too
    fireEvent.press( screen.getAllByText( "Quercus alba" )[0] );

    expect( Clipboard.setString ).toHaveBeenCalledWith( "Quercus alba" );
    expect( screen.getByText( "COPIED!" ) ).toBeOnTheScreen();
    await waitFor( () => expect( screen.queryByText( "COPIED!" ) ).not.toBeOnTheScreen() );
  } );

  it( "leaves out what the server fails to answer, and keeps the rest", async () => {
    const down = new Error( "Network request failed" );
    jest.spyOn( observationsApi, "fetchObservationsHistogram" ).mockRejectedValue( down );
    jest.spyOn( observationsApi, "fetchSpeciesCounts" ).mockRejectedValue( down );
    jest.spyOn( observationsApi, "searchObservations" ).mockRejectedValue( down );
    let failSimilarSpecies = () => {};
    jest.spyOn( identificationsApi, "fetchSimilarSpecies" )
      .mockReturnValue( new Promise( ( _resolve, reject ) => { failSimilarSpecies = () => reject( down ); } ) );
    await openSeenOak( { latitude: 37.5, longitude: -122.5 } );

    expect( await screen.findByText( "SIMILAR SPECIES" ) ).toBeOnTheScreen();
    expect( screen.UNSAFE_queryAllByType( ActivityIndicator ) ).toHaveLength( 1 );
    await act( async () => failSimilarSpecies() );
    expect( screen.UNSAFE_queryAllByType( ActivityIndicator ) ).toHaveLength( 0 );
    expect( screen.getByText( "TAXONOMY" ) ).toBeOnTheScreen();
    expect( screen.queryByText( "SEASONALITY" ) ).not.toBeOnTheScreen();
    expect( screen.queryByText( "Worldwide" ) ).not.toBeOnTheScreen();
  } );

  describe( "the location its map and numbers are for", () => {
    const deviceIsAt = ( latitude: number, longitude: number ) => jest.spyOn( Geolocation, "getCurrentPosition" )
      .mockImplementation( ( onSuccess ) => onSuccess( { coords: { latitude, longitude, accuracy: 10 } } as never ) );
    const mapRegion = async () => {
      await screen.findByText( "RANGE MAP" );
      return screen.UNSAFE_getByType( MapView ).props.region as unknown;
    };

    it( "is where the user saw it", async () => {
      deviceIsAt( 1, 2 );
      await openSeenOak( { latitude: 37.5, longitude: -122.5 } );

      await waitFor( async () => expect( await mapRegion() ).toMatchObject( { latitude: 37.5, longitude: -122.5 } ) );
    } );

    it( "is where the user is when they have not seen it", async () => {
      deviceIsAt( 1, 2 );
      await openUnseenOak();

      expect( await mapRegion() ).toMatchObject( { latitude: 1, longitude: 2 } );
    } );

    it.each( [
      ["equator", { latitude: 0, longitude: 32.5 }],
      ["prime meridian", { latitude: 51.5, longitude: 0 }],
    ] )( "can be on the %s", async ( _line, location ) => {
      const fetchSpeciesCounts = jest.spyOn( observationsApi, "fetchSpeciesCounts" ).mockResolvedValue( {
        page: 1, per_page: 1, results: [{ count: 7, taxon: apiOak }], total_results: 1,
      } );
      deviceIsAt( 1, 2 );
      await openSeenOak( location );

      await waitFor( async () => expect( await mapRegion() ).toMatchObject( location ) );
      expect( await screen.findByText( "Nearby" ) ).toBeOnTheScreen();
      expect( fetchSpeciesCounts ).toHaveBeenLastCalledWith(
        expect.objectContaining( { lat: location.latitude, lng: location.longitude, taxon_id: oak.id } )
      );
    } );

    it( "is unknown when neither the observation nor the device has one", async () => {
      jest.spyOn( Geolocation, "getCurrentPosition" ).mockImplementation( ( _onSuccess, onError ) => onError?.( { code: 1, message: "" } ) );
      jest.spyOn( observationsApi, "fetchSpeciesCounts" ).mockResolvedValue( {
        page: 1, per_page: 1, results: [{ count: 7, taxon: apiOak }], total_results: 1,
      } );
      await openSeenOak( { latitude: null, longitude: null } );

      expect( await screen.findByText( "Worldwide" ) ).toBeOnTheScreen();
      expect( screen.queryByText( "Nearby" ) ).not.toBeOnTheScreen();
      expect( screen.queryByText( "RANGE MAP" ) ).not.toBeOnTheScreen();
    } );
  } );
} );

describe( "Species in landscape", () => {
  beforeEach( () => {
    jest.spyOn( Dimensions, "get" ).mockReturnValue( { width: 1334, height: 750, scale: 2, fontScale: 2 } );
  } );

  it( "shows the user's photo first, then iNaturalist's photos with their credits", async () => {
    let answer: ( response: ApiResponse<ApiTaxonDetails> ) => void = () => {};
    jest.spyOn( taxaApi, "fetchTaxon" ).mockReturnValue( new Promise( ( resolve ) => { answer = resolve; } ) );
    await seedLocalCollection( { observations: [makeObservation( { uuidString: "my-oak", taxon: oak } )] } );
    renderApp( "Drawer", { screen: "Observations" } );

    const card = await screen.findByText( "White Oak" );
    jest.mocked( exists ).mockClear();
    fireEvent.press( card );
    // the screen misses a user's photo that loads after the server's answer (#124), so let it load first
    await waitFor( () => expect( exists ).toHaveBeenCalledWith( expect.stringContaining( "my-oak" ) ) );
    const lookups = jest.mocked( exists ).mock.results.map( ( { value } ) => value as Promise<boolean> );
    await act( async () => { await Promise.all( lookups ); } );
    await act( async () => answer( { page: 1, per_page: 1, results: [oakDetails], total_results: 1 } ) );

    await waitFor( () => expect( imageSources( screen.getByTestId( "species-photos-landscape" ) ) ).toEqual( [
      { uri: "file:///my-oak.jpg" },
      { uri: "https://example.org/hunt.jpg" },
      { uri: "https://example.org/mcdonald.jpg" },
    ] ) );
    expect( screen.getByText( "© Craig K. Hunt (CC-BY-NC-ND)" ) ).toBeVisible();
    expect( screen.getByText( "© Gary McDonald" ) ).toBeVisible();
  } );
} );

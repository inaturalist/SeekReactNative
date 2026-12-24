import type { MapMarkerProps, MapUrlTileProps } from "react-native-maps";
import { Marker, UrlTile } from "react-native-maps";

import icons from "../../assets/icons";
import { fireEvent, imageSources, renderApp, screen, waitFor, within } from "../helpers/renderApp";

const region = { latitude: 37.5, longitude: -122.5, latitudeDelta: 0.2, longitudeDelta: 0.2 };
// where the faked device is
const userLocation = { latitude: 42.42, longitude: 42.42 };

const map = () => screen.getByTestId( "range-map" );
const markers = () => within( map() )
  .UNSAFE_queryAllByType( Marker )
  .map( ( marker ) => ( { ...( marker.props as MapMarkerProps ).coordinate, icons: imageSources( marker ) } ) );
const tiles = () => within( map() ).UNSAFE_getByType( UrlTile ).props as MapUrlTileProps;

describe( "RangeMap", () => {
  it( "maps the species' range around the observation and marks the user", async () => {
    renderApp( "RangeMap", { region, id: 5212, seenDate: "Jun 1, 2024" } );
    expect( await screen.findByText( "RANGE MAP" ) ).toBeOnTheScreen();
    expect( screen.getByText( "LEGEND" ) ).toBeOnTheScreen();

    expect( map() ).toHaveProp( "region", region );
    expect( tiles().urlTemplate ).toContain( "taxon_id=5212&" );
    await waitFor( () => expect( markers() ).toEqual( [
      { latitude: 37.5, longitude: -122.5, icons: [icons.cameraOnMap] },
      { ...userLocation, icons: [icons.locationPin] },
    ] ) );
  } );

  it( "moves to the user's location on request", async () => {
    renderApp( "RangeMap", { region, id: 5212, seenDate: null } );

    fireEvent.press( await screen.findByLabelText( "Return to your current location" ) );

    expect( map() ).toHaveProp( "region", expect.objectContaining( userLocation ) );
  } );
} );

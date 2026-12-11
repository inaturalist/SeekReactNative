import type * as Navigation from "@react-navigation/native";
import React from "react";
import { act, fireEvent, render, screen } from "tests/jest-utils";

import RangeMap from "../../../../../components/Species/OnlineOnlyCards/RangeMap";

jest.mock( "@react-navigation/native", () => {
  const actualNav = jest.requireActual<typeof Navigation>( "@react-navigation/native" );
  // one object, like the real hook: a new one each render re-runs RangeMap's
  // [navigation] effect, refetches the location and renders again, forever
  const navigation = {
    navigate: jest.fn(),
    dispatch: jest.fn(),
    // To intercept on focus listener
    addListener: ( event: string, callback: ( ) => void ) => {
      if ( event === "focus" ) {
        callback();
      }
      return jest.fn();
    },
  };
  return {
    ...actualNav,
    useNavigation: () => navigation,
    useRoute: () => ( {
      params: {
        region: {
          latitude: 42.1234567,
          longitude: 42.1234567,
        },
        id: "some_id",
        seenDate: "some_date",
      },
    } ),
  };
} );

jest.mock( "../../../../../utility/locationHelpers", () => ( {
  __esModule: true,
  fetchTruncatedUserLocation: ( ) => {
    return new Promise( ( resolve ) => {
      resolve( {
        latitude: 42.42,
        longitude: 42.42,
      } );
    } );
  },
} ) );

// The mocked user location resolves on a microtask; waiting one macrotask inside act
// renders its marker before the test asserts
const renderRangeMap = async ( ) => {
  render( <RangeMap /> );
  await act( ( ) => new Promise<void>( ( resolve ) => { setTimeout( resolve, 0 ); } ) );
};

const containerID = "range-map-container";
const mapID = "range-map";
const buttonID = "user-location-button";

describe( "RangeMap", () => {
  test( "should render correctly", async () => {
    await renderRangeMap( );

    // renders the map
    await screen.findByTestId( containerID );
    // Create snapshot
    expect( screen ).toMatchSnapshot();
    screen.unmount();
  } );

  test( "should render the map with region as given in props", async () => {
    await renderRangeMap( );

    // renders the map with location passed in navigation props
    await screen.findByTestId( mapID );
    const map = screen.getByTestId( mapID );
    // Expect location given by props
    expect( map ).toHaveProp( "region", expect.objectContaining( {
      latitude: 42.1234567,
      longitude: 42.1234567,
    } ) );
    screen.unmount();
  } );

  test( "should change map region to user's location when button is pressed", async () => {
    await renderRangeMap( );

    // renders the user location button
    await screen.findByTestId( buttonID );
    const locationButton = screen.getByTestId( buttonID );
    expect( locationButton ).toBeTruthy();
    // Press the location button and expect the map to update
    fireEvent.press( locationButton );

    const map = screen.getByTestId( mapID );
    expect( map ).toHaveProp( "region", expect.objectContaining( { latitude: 42.42 } ) );
    // Create snapshot
    expect( screen ).toMatchSnapshot();
    screen.unmount();
  } );
} );

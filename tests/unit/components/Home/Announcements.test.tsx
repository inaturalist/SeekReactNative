import { act, waitFor } from "@testing-library/react-native";
import React from "react";
import { render, screen } from "tests/jest-utils";

import { searchAnnouncements } from "../../../../api/announcements";
import type { ApiAnnouncement, ApiResponse } from "../../../../api/types";
import Announcements from "../../../../components/Home/Announcements/Announcements";

jest.mock( "../../../../api/announcements" );

// The real helper makes a network request before search runs, so waitFor timed out under load
jest.mock( "../../../../utility/tokenHelpers", () => ( {
  fetchJSONWebToken: jest.fn( () => Promise.resolve( "some_api_token" ) ),
} ) );

const mockAnnouncement: ApiAnnouncement = {
  id: 1,
  body: "<p>This is a mobile announcement</p>",
  dismissible: false,
  start: "1971-01-01T00:00:00.000Z",
  placement: "mobile/home",
};

const mockDismissibleAnnouncement: ApiAnnouncement = {
  id: 2,
  body: "<p>This is a dismissible announcement</p>",
  dismissible: true,
  start: "1971-01-02T00:00:00.000Z",
  placement: "mobile/home",
};

const mockResponse = ( results: ApiAnnouncement[] ): ApiResponse<ApiAnnouncement> => ( {
  page: 1,
  per_page: 20,
  results,
  total_results: results.length,
} );

const containerID = "announcements-container";

// The mocked requests resolve on microtasks; waiting one macrotask inside act lets the
// announcement load and the webview mount there, instead of during findBy polling
const renderAnnouncements = async ( ) => {
  render( <Announcements /> );
  await act( ( ) => new Promise<void>( ( resolve ) => { setTimeout( resolve, 0 ); } ) );
};

describe( "Announcements", () => {
  beforeEach( ( ) => {
    jest.mocked( searchAnnouncements ).mockResolvedValue( mockResponse( [] ) );
  } );

  test( "should search announcements with locale as param", async () => {
    await renderAnnouncements( );
    await waitFor( () => expect( searchAnnouncements ).toHaveBeenCalledWith(
        expect.objectContaining( { locale: "en" } ),
        expect.anything()
     ) );
  } );

  test( "should not render without announcements", async () => {
    await renderAnnouncements( );

    await waitFor( () => expect( searchAnnouncements ).toHaveBeenCalled() );

    const container = screen.queryByTestId( containerID );
    expect( container ).toBeNull();
  } );

  describe( "with announcement", () => {
    beforeEach( ( ) => {
        jest.mocked( searchAnnouncements ).mockResolvedValue( mockResponse( [mockAnnouncement] ) );
    } );

    test( "should render correctly", async () => {
        await renderAnnouncements( );

        await waitFor( () => expect( searchAnnouncements ).toHaveBeenCalled() );

        const container = await screen.findByTestId( containerID );
        expect( container ).toBeTruthy();
    } );

    test( "should show body text", async () => {
        await renderAnnouncements( );

        await waitFor( () => expect( searchAnnouncements ).toHaveBeenCalled() );

        const webview = await screen.findByTestId( "announcements-webview" );
        expect( webview ).toBeTruthy();
        expect( webview.props.source ).toStrictEqual( {
          html: mockAnnouncement.body,
        } );
    } );

    test( "should not show dismiss button", async () => {
        await renderAnnouncements( );

        await screen.findByTestId( "announcements-webview" );

        const text = screen.queryByText( "DISMISS" );
        expect( text ).toBeNull();
    } );
  } );

  describe( "with dismissible announcement", () => {
    beforeEach( ( ) => {
        jest.mocked( searchAnnouncements ).mockResolvedValue( mockResponse( [mockDismissibleAnnouncement] ) );
    } );

    test( "should show dismiss button", async () => {
      await renderAnnouncements( );

      await waitFor( () => expect( searchAnnouncements ).toHaveBeenCalled() );

      const button = await screen.findByText( "DISMISS" );
      expect( button ).toBeTruthy();
    } );
  } );

  describe( "with multiple announcements", () => {
    beforeEach( ( ) => {
        // Oldest last here
        jest.mocked( searchAnnouncements ).mockResolvedValue(
          mockResponse( [mockDismissibleAnnouncement, mockAnnouncement] )
        );
    } );

    test( "show announcement with oldest start date", async () => {
      await renderAnnouncements( );

      await waitFor( () =>
        expect( searchAnnouncements ).toHaveBeenCalled()
      );

      // Test for oldest announcement
      const webview = await screen.findByTestId( "announcements-webview" );
      expect( webview ).toBeTruthy();
      expect( webview.props.source ).toStrictEqual( {
        html: mockAnnouncement.body,
      } );
    } );
  } );

} );

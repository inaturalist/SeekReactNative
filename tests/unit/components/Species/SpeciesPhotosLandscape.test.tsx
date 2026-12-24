import React from "react";
import { flushAnimationFrame, render, screen } from "tests/jest-utils";

import SpeciesPhotosLandscape from "../../../../components/Species/SpeciesPhotosLandscape";

const mockPhotos = [
    {
        attribution:
        "(c) Craig K. Hunt, some rights reserved (CC BY-NC-ND), uploaded by Craig K. Hunt",
        flags: [],
        id: 101327658,
        license_code: "cc-by-nc-nd",
        medium_url:
        "https://inaturalist-open-data.s3.amazonaws.com/photos/101327658/medium.jpg",
        original_dimensions: [{}],
        square_url:
        "https://inaturalist-open-data.s3.amazonaws.com/photos/101327658/square.jpg",
        url: "https://inaturalist-open-data.s3.amazonaws.com/photos/101327658/square.jpg",
    },
];
const mockLoading = false;
const mockId = 101;

jest.mock( "../../../../utility/customHooks/useSeenTaxa", () => ( {
  __esModule: true,
  useSeenTaxa: jest.fn( () => null ),
} ) );

jest.mock( "../../../../utility/customHooks/useUserPhoto", () => ( {
  __esModule: true,
  useUserPhoto: jest.fn( () => ( { uri: "some_uri" } ) ),
} ) );

const containerID = "species-photos-landscape";

describe( "SpeciesPhotosLandscape", () => {
  test( "should render correctly", async () => {
    render( <SpeciesPhotosLandscape photos={mockPhotos} loading={mockLoading} id={mockId} /> );
    const container = await screen.findByTestId( containerID );
    await flushAnimationFrame( );
    expect( container ).toBeTruthy();
    expect( screen ).toMatchSnapshot();
  } );

  test( "should render all-rights-reserved photos with attribution", async () => {
    const arrPhotos = [
      {
        attribution: "(c) Gary McDonald, all rights reserved, uploaded by Gary McDonald",
        license_code: null,
        medium_url: "https://static.inaturalist.org/photos/1114606/medium.JPG",
      },
    ];

    render( <SpeciesPhotosLandscape photos={arrPhotos} loading={mockLoading} id={mockId} /> );
    const container = await screen.findByTestId( containerID );
    await flushAnimationFrame( );
    expect( container ).toBeTruthy();
    expect( screen.getByText( /Gary McDonald/ ) ).toBeTruthy();
  } );
} );

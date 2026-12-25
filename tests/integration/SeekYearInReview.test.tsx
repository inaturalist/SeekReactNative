import { Platform } from "react-native";
import Geolocation from "react-native-geolocation-service";
import type { MapMarkerProps } from "react-native-maps";
import { Marker } from "react-native-maps";
import type { CircleProps } from "react-native-svg";
import { Circle } from "react-native-svg";
import type { WebViewProps } from "react-native-webview";
import WebView from "react-native-webview";

import * as observationsApi from "../../api/observations";
import * as taxaApi from "../../api/taxa";
import badges from "../../assets/badges";
import type { ObservationPOJO } from "../../localCollection/types";
import type { Unparsed } from "../factories";
import { makeBadge, makeChallenge, makeObservation, makeTaxon } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { act, fireEvent, imageSources, renderApp, screen, topToBottom, waitFor, within } from "../helpers/renderApp";
import { setToday } from "../helpers/setToday";
import { signIn } from "../helpers/signIn";

const plants = 47126;
const birds = 3;
const mammals = 40151;

// without a photo, which would load after most tests are done
const observed = ( iconicTaxonId: number, date: string, overrides: Partial<Unparsed<ObservationPOJO>> = {} ) => makeObservation( {
  date: new Date( date ),
  taxon: makeTaxon( { iconicTaxonId, defaultPhoto: null } ),
  ...overrides,
} );

const card = "yir-card";

describe( "Year in Review card on the home screen", () => {
  const renderHome = async ( today: string, observations: ObservationPOJO[] ) => {
    setToday( today );
    await seedLocalCollection( { observations, challenges: [makeChallenge()] } );
    renderApp( "Drawer", { screen: "Home" } );
    // comes from the local collection, like the card
    expect( await screen.findByText( "TAKE THE CHALLENGE" ) ).toBeOnTheScreen();
  };

  it( "opens this year's review in December", async () => {
    await renderHome( "2022-12-15", [observed( plants, "2022-06-01" )] );

    fireEvent.press( within( await screen.findByTestId( card ) ).getByText( "VIEW MY SEEK REVIEW" ) );

    expect( await screen.findByTestId( "seek-yir-screen-container" ) ).toBeVisible();
  } );

  it( "shows last year's review in January", async () => {
    await renderHome( "2023-01-15", [observed( plants, "2022-06-01" )] );

    expect( await screen.findByTestId( card ) ).toBeVisible();
  } );

  it( "is hidden in the other months", async () => {
    await renderHome( "2022-11-15", [observed( plants, "2022-06-01" )] );

    expect( screen.queryByTestId( card ) ).not.toBeOnTheScreen();
  } );

  it( "is hidden when the user observed nothing that year", async () => {
    await renderHome( "2022-12-15", [observed( plants, "2021-06-01" )] );

    expect( screen.queryByTestId( card ) ).not.toBeOnTheScreen();
  } );
} );

describe( "Year in Review", () => {
  const observations = [
    observed( plants, "2022-02-10" ),
    observed( plants, "2022-05-10" ),
    observed( plants, "2022-05-11" ),
    observed( birds, "2022-05-12" ),
    observed( birds, "2022-09-10" ),
    observed( mammals, "2022-09-11", { latitude: null, longitude: null } ),
    // of another year
    observed( mammals, "2021-12-31" ),
  ];
  const allBadges = [
    makeBadge( { key: "tadpole" } ),
    makeBadge( { key: "cub", earnedDate: new Date( "2022-05-10" ) } ),
    ...["plant1", "bird1", "mammal1"].map( ( key ) => makeBadge( { key, earnedDate: new Date( "2022-05-12" ) } ) ),
  ];

  // the side menu, which is always there, repeats some of the headings
  const review = () => within( screen.getByTestId( "seek-yir-screen-container" ) );
  const renderReview = async () => {
    renderApp( "Drawer", { screen: "SeekYearInReview" } );
    expect( await screen.findByText( "OBSERVATIONS BY MONTH" ) ).toBeVisible();
  };

  beforeEach( () => { setToday( "2022-12-15" ); } );

  it( "counts the species of the year, and shows the user's level on tap", async () => {
    await seedLocalCollection( { observations, badges: allBadges } );
    await renderReview();

    expect( await screen.findByText( "IN 2022, YOU OBSERVED" ) ).toBeVisible();
    fireEvent.press( screen.getByText( "6 NEW SPECIES" ) );

    expect( await screen.findByText( "CUB" ) ).toBeOnTheScreen();
  } );

  it( "shows the three kinds of species seen most, with their badges and counts", async () => {
    await seedLocalCollection( { observations, badges: allBadges } );
    await renderReview();

    expect( await screen.findByText( "TOP SPECIES" ) ).toBeVisible();
    expect( screen.getAllByTestId( "species-badge-earned" ).map( ( { props } ) => ( props as { accessibilityLabel: string } ).accessibilityLabel ) )
      .toEqual( ["1 plant!", "1 bird!", "1 mammal!"] );
    expect( screen.getAllByText( /^[123]$/ ).map( ( node ) => ( node.props as { children: string } ).children ) )
      .toEqual( ["3", "2", "1"] );
    expect( screen.getAllByText( /^(plants|birds|mammals)$/ ).map( ( node ) => ( node.props as { children: string } ).children ) )
      .toEqual( ["plants", "birds", "mammals"] );
  } );

  it( "charts the observations of each month", async () => {
    await seedLocalCollection( { observations } );
    await renderReview();
    await screen.findByText( "OBSERVATIONS MAP" );
    const chart = screen.getByTestId( "year-in-review-chart-container" );

    // the chart draws once it knows its size
    const layout = { nativeEvent: { layout: { width: 300, height: 100 } } };
    const drawings = chart.findAll( ( node ) => typeof node.type === "string" && !!( node.props as { onLayout?: unknown } ).onLayout );
    drawings.forEach( ( drawing ) => { fireEvent( drawing, "layout", layout ); } );

    const points = within( chart ).UNSAFE_getAllByType( Circle ).map( ( { props } ) => props as CircleProps );
    expect( points ).toHaveLength( 12 );
    const heights = points.map( ( { cy } ) => Number( cy ) );
    const none = Math.max( ...heights );
    const top = Math.min( ...heights );
    const observationsAt = heights.map( ( y ) => Math.round( 3 * ( none - y ) / ( none - top ) ) );
    expect( observationsAt ).toEqual( [0, 1, 0, 0, 3, 0, 0, 0, 2, 0, 0, 0] );
    // the observations' photos are still being looked up
    await act( async () => { await Promise.resolve(); } );
  } );

  it( "maps the observations that have a location, and opens the full map", async () => {
    await seedLocalCollection( {
      observations: [
        observed( plants, "2022-02-10", { latitude: 42, longitude: -42 } ),
        observed( birds, "2022-05-10", { latitude: -42, longitude: 42 } ),
        observed( mammals, "2022-06-10", { latitude: null, longitude: null } ),
      ],
    } );
    await renderReview();
    const markers = () => screen.UNSAFE_queryAllByType( Marker ).map( ( { props } ) => ( props as MapMarkerProps ).coordinate );
    const expected = [
      { latitude: 42, longitude: -42 },
      { latitude: -42, longitude: 42 },
      // where the faked device is
      { latitude: 42.42, longitude: 42.42 },
    ];
    await waitFor( () => expect( markers() ).toEqual( expected ) );

    fireEvent.press( screen.getByText( "VIEW OBSERVATIONS MAP" ) );

    const fullMap = await screen.findByTestId( "observations-map" );
    await waitFor( () => expect(
      within( fullMap ).UNSAFE_queryAllByType( Marker ).map( ( { props } ) => ( props as MapMarkerProps ).coordinate )
    ).toEqual( expected ) );
  } );

  it( "maps observations and a user on the equator", async () => {
    jest.spyOn( Geolocation, "getCurrentPosition" )
      .mockImplementation( ( onSuccess ) => onSuccess( { coords: { latitude: 0, longitude: 32.5, accuracy: 10 } } as never ) );
    await seedLocalCollection( { observations: [
      observed( plants, "2022-02-10", { latitude: 0, longitude: 32.25 } ),
      // how versions before May 2020 stored an observation without a location
      observed( birds, "2022-05-10", { latitude: 0, longitude: 0 } ),
    ] } );
    await renderReview();

    await waitFor( () => expect(
      screen.UNSAFE_queryAllByType( Marker ).map( ( { props } ) => ( props as MapMarkerProps ).coordinate )
    ).toEqual( [{ latitude: 0, longitude: 32.25 }, { latitude: 0, longitude: 32.5 }] ) );

    fireEvent.press( screen.getByText( "VIEW OBSERVATIONS MAP" ) );
    fireEvent.press( await screen.findByTestId( "user-location-button" ) );
    expect( screen.getByTestId( "observations-map" ) ).toHaveProp( "region", expect.objectContaining( { latitude: 0, longitude: 32.5 } ) );
  } );

  it( "leaves out the map, top species and challenges when there is nothing to show in them", async () => {
    await seedLocalCollection( {
      observations: [observed( plants, "2022-02-10", { latitude: null, longitude: null } )],
      badges: [makeBadge( { key: "tadpole" } )],
    } );
    await renderReview();

    expect( await screen.findByText( "1 NEW SPECIES" ) ).toBeVisible();
    expect( screen.queryByText( "OBSERVATIONS MAP" ) ).not.toBeOnTheScreen();
    expect( screen.queryByText( "TOP SPECIES" ) ).not.toBeOnTheScreen();
    expect( review().queryByText( "CHALLENGES" ) ).not.toBeOnTheScreen();
  } );

  it( "shows each observation's photo and date, and opens the species on tap", async () => {
    const oak = observed( plants, "2022-02-10T09:00:00Z", {
      taxon: makeTaxon( { name: "Quercus alba", preferredCommonName: "White Oak" } ),
    } );
    const pigeon = observed( birds, "2022-12-03T10:00:00Z", {
      taxon: makeTaxon( { name: "Columba livia", preferredCommonName: null } ),
    } );
    await seedLocalCollection( { observations: [oak, pigeon] } );
    await renderReview();

    expect( await screen.findByText( "White Oak observed on Feb 10, 2022, 9:00 AM" ) ).toBeVisible();
    // a species without a common name goes by its scientific name
    expect( screen.getByText( "Columba livia observed on Dec 3, 2022, 10:00 AM" ) ).toBeVisible();
    const photos = screen.getByTestId( "year-in-review-photos-container" );
    await waitFor( () => expect( imageSources( photos ) ).toEqual( expect.arrayContaining( [
      { uri: oak.taxon?.defaultPhoto?.mediumUrl },
      { uri: pigeon.taxon?.defaultPhoto?.mediumUrl },
    ] ) ) );
    // more photos to the right of the first one
    expect( within( photos ).getByLabelText( "Scroll right" ) ).toBeVisible();
    expect( within( photos ).queryByLabelText( "Scroll left" ) ).not.toBeOnTheScreen();

    const fetchTaxon = jest.spyOn( taxaApi, "fetchTaxon" );
    fireEvent.press( screen.getByText( "White Oak observed on Feb 10, 2022, 9:00 AM" ) );
    // the species screen asks the server for the details of its species
    await waitFor( () => expect( fetchTaxon ).toHaveBeenCalledWith( oak.taxon?.id, expect.anything() ) );
  } );

  it( "counts and shows the badges of the challenges completed that year", async () => {
    await seedLocalCollection( {
      challenges: [
        ...[0, 1].map( ( index ) => ( {
          ...makeChallenge( { index, numbersObserved: [20] } ),
          percentComplete: 100,
          completedDate: new Date( "2022-04-30" ),
        } ) ),
        { ...makeChallenge( { index: 2, numbersObserved: [13] } ), completedDate: new Date( "2021-04-30" ) },
      ],
    } );
    await renderReview();

    expect( await review().findByText( "CHALLENGES" ) ).toBeVisible();
    expect( screen.getByText( /^You\s+earned\s+2\s+challenge\s+badges\s+in\s+2022\.\s*$/ ) ).toBeVisible();
    // padded to a row of three
    expect( imageSources( topToBottom( screen.getAllByTestId( "badge-container" ) )[0] ) )
      .toEqual( [badges.badge_ourplanet_april, badges.badge_ourplanet_may, badges.badge_empty] );
  } );

  describe( "for a signed-in user", () => {
    const postedInYear = ( count: number ) => jest.spyOn( observationsApi, "searchObservations" )
      .mockImplementation( ( { year } ) => Promise.resolve( {
        page: 1,
        per_page: 0,
        results: [],
        // 99 in all years
        total_results: year === 2022 ? count : 99,
      } ) );
    beforeEach( signIn );

    it( "counts what they posted to iNaturalist that year", async () => {
      const searchObservations = postedInYear( 60 );
      await renderReview();

      expect( await screen.findByText( /^You\s+posted\s+60\s+observations\s+to\s+iNaturalist\s+using\s+Seek\s+in\s+2022\.\s*$/ ) ).toBeVisible();
      expect( review().getByText( "INATURALIST" ) ).toBeVisible();
      expect( screen.getByText( "Thank you for contributing to our community!" ) ).toBeVisible();
      expect( searchObservations ).toHaveBeenCalledWith( expect.objectContaining( { user_id: "seeker" } ) );
    } );

    it( "does not thank them when they posted nothing", async () => {
      postedInYear( 0 );
      await renderReview();

      expect( await screen.findByText( /^You\s+posted\s+0\s+observations/ ) ).toBeVisible();
      expect( screen.queryByText( "Thank you for contributing to our community!" ) ).not.toBeOnTheScreen();
    } );
  } );

  it( "leaves out the iNaturalist section for a signed-out user", async () => {
    await seedLocalCollection( { observations } );
    await renderReview();

    expect( await screen.findByText( "OBSERVATIONS MAP" ) ).toBeVisible();
    expect( review().queryByText( "INATURALIST" ) ).not.toBeOnTheScreen();
  } );

  it( "asks for a donation and tells the donation page where the user came from", async () => {
    await renderReview();
    expect( screen.getByText( /^Thank you for using Seek!/ ) ).toBeVisible();
    expect( screen.getByText( /^As a small team, we greatly appreciate/ ) ).toBeVisible();

    // iOS shows a link to copy instead of the page
    jest.replaceProperty( Platform, "OS", "android" );
    fireEvent.press( screen.getByText( "DONATE" ) );

    await waitFor( () => expect(
      screen.UNSAFE_getAllByType( WebView ).map( ( { props } ) => ( props as WebViewProps ).source )
    ).toContainEqual( { uri: expect.stringContaining( "utm_campaign=2022-year-in-review" ) as string } ) );
  } );
} );

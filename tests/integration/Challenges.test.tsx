import type { TextProps } from "react-native";

import badges from "../../assets/badges";
import icons from "../../assets/icons";
import { challenge } from "../../localCollection/challenges";
import { makeChallenge, makeObservation } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";
import { fireEvent, imageSources, renderApp, screen, topToBottom, waitFor, within } from "../helpers/renderApp";
import { setToday } from "../helpers/setToday";

// by their index in challengesDict, one per month from April 2019
const connectivity = 0;
const biodiversity = 1;
const community = 2;

const challengeScreen = () => screen.getByTestId( "challenge-screen-container" );

// the section headers and, under each, its challenges with their progress
const sections = () => topToBottom(
  within( challengeScreen() ).getAllByText( /^(IN PROGRESS|NOT STARTED|COMPLETED|START NOW|\d+%|.* CHALLENGE)$/ )
).map( ( { props } ) => ( props as TextProps ).children );

describe( "Challenges", () => {
  it( "lists the challenges under in progress, not started and completed", async () => {
    setToday( "2019-06-15" );
    await seedLocalCollection( {
      challenges: [
        makeChallenge( { index: connectivity, numbersObserved: [10] } ),
        makeChallenge( { index: biodiversity, numbersObserved: [0, 0, 0, 0, 0] } ),
      ],
      // 5 of the 20 species the biodiversity challenge asks for
      observations: Array.from( { length: 5 }, () => makeObservation() ),
    } );
    renderApp( "Drawer", { screen: "Challenges" } );

    await waitFor( () => expect( sections() ).toEqual( [
      "IN PROGRESS",
      "BIODIVERSITY CHALLENGE",
      "25%",
      "NOT STARTED",
      "COMMUNITY CHALLENGE",
      "START NOW",
      "COMPLETED",
      "CONNECTIVITY CHALLENGE",
    ] ) );
    expect( screen.getByText( "Our Planet - May 2019" ) ).toBeVisible();
    expect( imageSources( challengeScreen() ) ).toEqual( expect.arrayContaining( [
      badges.badge_empty,
      badges.badge_empty,
      badges.badge_ourplanet_april,
      icons.completed,
    ] ) );
  } );

  it( "invites a new user to start a challenge", async () => {
    setToday( "2019-04-15" );
    renderApp( "Drawer", { screen: "Challenges" } );

    expect( await screen.findByText( "Start a new challenge below to earn badges!" ) ).toBeVisible();
    expect( screen.getByText( "Your completed challenges will appear here." ) ).toBeVisible();
    expect( sections() ).toEqual( ["IN PROGRESS", "NOT STARTED", "CONNECTIVITY CHALLENGE", "START NOW", "COMPLETED"] );
  } );

  it( "tells a user who completed every challenge that there are no new ones", async () => {
    setToday( "2019-04-15" );
    await seedLocalCollection( { challenges: [makeChallenge( { index: connectivity, numbersObserved: [10] } )] } );
    renderApp( "Drawer", { screen: "Challenges" } );

    expect( await screen.findByText( "You’ve completed all available challenges!" ) ).toBeVisible();
    expect( sections() ).toEqual( ["COMPLETED", "CONNECTIVITY CHALLENGE"] );
  } );

  it( "starts a challenge and opens it", async () => {
    setToday( "2019-06-15" );
    renderApp( "Drawer", { screen: "Challenges" } );

    const card = await screen.findByTestId( "challenge-card-challenges.productivity" );
    fireEvent.press( within( card ).getByText( "START NOW" ) );

    expect( await screen.findByText( "YOUR MISSION:" ) ).toBeVisible();
    expect( ( await challenge( community ) )?.startedDate ).toEqual( expect.any( Date ) );
  } );
} );

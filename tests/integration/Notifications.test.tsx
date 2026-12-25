import badges from "../../assets/badges";
import notificationIcons from "../../assets/notifications";
import type { NotificationPOJO } from "../../localCollection/types";
import { seedLocalCollection } from "../helpers/localCollection";
import { fireEvent, imageSources, renderApp, screen, waitFor, within } from "../helpers/renderApp";

const newChallenge: NotificationPOJO = {
  challengeIndex: 2,
  iconName: "badge_empty",
  index: 1,
  message: "notifications.view_challenges",
  nextScreen: "ChallengeDetails",
  seen: false,
  title: "notifications.new_challenge",
  viewed: false,
};

const completedChallenge: NotificationPOJO = {
  ...newChallenge,
  challengeIndex: 0,
  index: 0,
  seen: true,
  title: "notifications.challenge_completed",
  viewed: true,
};

const notification = ( name: RegExp ) => screen.getByRole( "button", { name } );
const dot = "unseen-notification-dot";

describe( "Notifications", () => {
  it( "lists the notifications newest first and marks the one the user has not opened", async () => {
    await seedLocalCollection( { notifications: [completedChallenge, newChallenge] } );
    renderApp( "Drawer", { screen: "Notifications" } );

    expect( await screen.findByText( "There's a new challenge available!" ) ).toBeVisible();
    expect( within( notification( /new challenge/ ) ).getByText( "View challenge" ) ).toBeVisible();
    expect( within( notification( /new challenge/ ) ).getByTestId( dot ) ).toBeVisible();
    expect( within( notification( /Congrats/ ) ).queryByTestId( dot ) ).toBeNull();
    expect( imageSources( screen.getByTestId( "notifications-screen-container" ) )
      .filter( ( source ) => source === notificationIcons.badge_empty || source === badges.badge_ourplanet_april ) )
      .toEqual( [notificationIcons.badge_empty, badges.badge_ourplanet_april] );
  } );

  it( "opens the challenge, and the notification is no longer marked when the user comes back", async () => {
    await seedLocalCollection( { notifications: [newChallenge] } );
    renderApp( "Drawer", { screen: "Notifications" } );

    fireEvent.press( await screen.findByText( "There's a new challenge available!" ) );
    expect( await screen.findByText( "COMMUNITY CHALLENGE" ) ).toBeVisible();
    fireEvent.press( screen.getByLabelText( "Go back to previous screen" ) );

    await waitFor( () => expect( screen.queryByTestId( dot ) ).not.toBeOnTheScreen() );
    expect( screen.getByText( "There's a new challenge available!" ) ).toBeVisible();
  } );

  it( "explains the screen when there are none", async () => {
    renderApp( "Drawer", { screen: "Notifications" } );

    expect( await screen.findByText( "YOU DON’T HAVE ANY NOTIFICATIONS YET!" ) ).toBeVisible();
  } );
} );

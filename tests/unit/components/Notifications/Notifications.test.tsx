import React from "react";
import type { Unmanaged } from "realm";
import { flushAnimationFrame, render, screen } from "tests/jest-utils";

import NotificationsScreen from "../../../../components/Notifications/Notifications";
import type NotificationRealm from "../../../../models/NotificationRealm";

const mockNotifications: Unmanaged<NotificationRealm>[] = [
  {
    challengeIndex: 37,
    iconName: "badge_empty",
    index: 0,
    message: "notifications.view_challenges",
    nextScreen: "ChallengeDetails",
    seen: false,
    title: "notifications.new_challenge",
    viewed: false,
  },
  {
    challengeIndex: 36,
    iconName: "badge_empty",
    index: 0,
    message: "notifications.view_challenges",
    nextScreen: "ChallengeDetails",
    seen: true,
    title: "notifications.new_challenge",
    viewed: true,
  },
];

jest.mock(
  "../../../../components/Notifications/hooks/notificationHooks",
  () => ( {
    __esModule: true,
    default: jest.fn( () => mockNotifications ),
  } )
);

const containerID = "notifications-screen-container";

describe( "NotificationsScreen", () => {
  test( "should render correctly", async () => {
    render( <NotificationsScreen /> );
    const container = await screen.findByTestId( containerID );
    await flushAnimationFrame( );
    expect( container ).toBeTruthy();
    expect( screen ).toMatchSnapshot();
  } );
} );

import { render } from "@testing-library/react-native";
import React from "react";

import RootStack from "../../components/Navigation/RootStack";
import type { RootStackParamList } from "../../components/Navigation/types";
import AppProviders from "../../components/Providers/AppProviders";

type RouteArgs = {
  [Name in keyof RootStackParamList]: undefined extends RootStackParamList[Name]
    ? [name: Name, params?: RootStackParamList[Name]]
    : [name: Name, params: RootStackParamList[Name]];
}[keyof RootStackParamList];

// The seam for new tests: the app's navigation stack inside its real providers, over the in-memory local collection
// and the faked API (tests/helpers/fakeApi.ts). Works in tests/integration only.
// Takes the route to open like navigate() does, or starts at the splash screen:
// renderApp( "Drawer", { screen: "Observations" } )
const renderApp = ( ...[name, params]: RouteArgs | [] ) => render(
  <AppProviders>
    <RootStack initialState={name && { routes: [{ name, params }] }} />
  </AppProviders>
);

export * from "@testing-library/react-native";
export { renderApp };

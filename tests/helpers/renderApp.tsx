import { render, within } from "@testing-library/react-native";
import React from "react";
import type { ImageProps, ViewProps } from "react-native";
import { Image, StyleSheet } from "react-native";
import type { ReactTestInstance } from "react-test-renderer";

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

// FlashList places its cells by their top; the tree has them in the order they were created
const topInList = ( node: ReactTestInstance | null ): number => {
  if ( !node ) { return 0; }
  const top = StyleSheet.flatten( ( node.props as ViewProps ).style )?.top;
  return typeof top === "number" ? top : topInList( node.parent );
};

// Elements in the order the user reads them, also when they are in a vertical FlashList
const topToBottom = ( nodes: ReactTestInstance[] ) => [...nodes].sort( ( a, b ) => topInList( a ) - topInList( b ) );

// The sources of the photos and icons inside an element; those in a vertical FlashList come top to bottom.
// Most images have no label, so no other query finds them.
const imageSources = ( container: ReactTestInstance ) => topToBottom( within( container ).UNSAFE_queryAllByType( Image ) )
  .map( ( { props } ) => ( props as ImageProps ).source );

export * from "@testing-library/react-native";
export { imageSources, renderApp, topToBottom };

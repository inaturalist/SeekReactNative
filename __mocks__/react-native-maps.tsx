import type { PropsWithChildren } from "react";
import React from "react";
import type { ViewProps } from "react-native";
import { View } from "react-native";

export const MOCK_MAP_BOUNDARIES = {
  northEast: { latitude: 3, longitude: 4 },
  southWest: { latitude: 1, longitude: 2 },
};

export const animateToRegion = jest.fn();

interface MockMapViewHandle {
  animateToRegion: typeof animateToRegion;
  getMapBoundaries: () => Promise<typeof MOCK_MAP_BOUNDARIES>;
}

type MockViewProps = PropsWithChildren<ViewProps>;

const MockMapView = React.forwardRef<MockMapViewHandle, MockViewProps>( ( { children, ...props }, ref ) => {
  React.useImperativeHandle( ref, () => ( {
    animateToRegion,
    getMapBoundaries: () => Promise.resolve( MOCK_MAP_BOUNDARIES ),
  } ) );
  return React.createElement( View, props, children );
} );

const MockUrlTile = ( { testID, urlTemplate, ...props }: ViewProps & { urlTemplate: string } ) => {
  // urlTemplate is not a View prop, but passing it through keeps it visible to tests
  const tileProps = { testID, urlTemplate, ...props };
  return React.createElement( View, tileProps );
};

const MockPassThroughView = ( { children, ...props }: MockViewProps ) => (
  React.createElement( View, props, children )
);

export const MAP_TYPES = {
  STANDARD: "standard",
  SATELLITE: "satellite",
  HYBRID: "hybrid",
  TERRAIN: "terrain",
  NONE: "none",
  MUTEDSTANDARD: "mutedStandard",
  SATELLITE_FLYOVER: "satelliteFlyover",
  HYBRID_FLYOVER: "hybridFlyover",
};

export const Animated = Object.assign( MockMapView, { Animated: MockMapView } );

export const MarkerAnimated = { Animated: MockPassThroughView };
export const OverlayAnimated = { Animated: MockPassThroughView };

export default MockMapView;
export {
  MockPassThroughView as Callout,
  View as CalloutSubview,
  MockPassThroughView as Circle,
  View as Geojson,
  View as Heatmap,
  View as LocalTile,
  MockPassThroughView as Marker,
  MockPassThroughView as Overlay,
  View as Polygon,
  View as Polyline,
  MockUrlTile as UrlTile,
  View as WMSTile,
};
export const PROVIDER_GOOGLE = "google";
export const PROVIDER_DEFAULT = "default";

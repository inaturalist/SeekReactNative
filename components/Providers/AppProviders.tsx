import type { PropsWithChildren } from "react";
import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import ErrorBoundary from "../ErrorBoundary";
import { AppOrientationProvider } from "./AppOrientationProvider";
import { CameraLocationPreferenceProvider } from "./CameraLocationPreferenceProvider";
import { ChallengeProvider } from "./ChallengeProvider";
import { LanguageProvider } from "./LanguageProvider";
import { ObservationProvider } from "./ObservationProvider";
import { SpeciesDetailProvider } from "./SpeciesDetailProvider";
import { SpeciesNearbyProvider } from "./SpeciesNearbyProvider";
import { UserLoginProvider } from "./UserLoginProvider";

const style = { flex: 1 } as const;

// Everything the navigation stack is rendered inside, shared by the app and the integration tests
const AppProviders = ( { children }: PropsWithChildren ) => (
  <AppOrientationProvider>
    <UserLoginProvider>
      <LanguageProvider>
        <CameraLocationPreferenceProvider>
          <ObservationProvider>
            <SpeciesNearbyProvider>
              <ChallengeProvider>
                <SpeciesDetailProvider>
                  <GestureHandlerRootView style={style}>
                    <SafeAreaProvider>
                      <ErrorBoundary>
                        {children}
                      </ErrorBoundary>
                    </SafeAreaProvider>
                  </GestureHandlerRootView>
                </SpeciesDetailProvider>
              </ChallengeProvider>
            </SpeciesNearbyProvider>
          </ObservationProvider>
        </CameraLocationPreferenceProvider>
      </LanguageProvider>
    </UserLoginProvider>
  </AppOrientationProvider>
);

export default AppProviders;

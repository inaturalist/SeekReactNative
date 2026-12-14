import type { RenderOptions } from "@testing-library/react-native";
import { act, render } from "@testing-library/react-native";
import type { PropsWithChildren, ReactElement } from "react";
import React from "react";

import { AppOrientationProvider } from "../components/Providers/AppOrientationProvider";
import { ChallengeProvider } from "../components/Providers/ChallengeProvider";
import { LanguageContext } from "../components/Providers/LanguageProvider";
import { ObservationProvider } from "../components/Providers/ObservationProvider";
import { SpeciesDetailProvider } from "../components/Providers/SpeciesDetailProvider";
import { UserContext } from "../components/Providers/UserLoginProvider";

const AllTheProviders = ( { children }: PropsWithChildren ) => {
  return (
    <LanguageContext.Provider
      value={{
        preferredLanguage: "en",
        toggleLanguagePreference: jest.fn(),
      }}
    >
      <UserContext.Provider
        value={{
          login: "some_token",
          userProfile: {
            login: "some_name",
            icon: "some_photo",
            isAdmin: false,
          },
          updateLogin: jest.fn(),
        }}
      >
        <AppOrientationProvider>
          <SpeciesDetailProvider>
            <ChallengeProvider>
              <ObservationProvider>
                {children}
              </ObservationProvider>
            </ChallengeProvider>
          </SpeciesDetailProvider>
        </AppOrientationProvider>
      </UserContext.Provider>
    </LanguageContext.Provider>
  );
};

const customRender = ( ui: ReactElement, options?: RenderOptions ) =>
  render( ui, { wrapper: AllTheProviders, ...options } );

// FlashList sets its loaded state in a requestAnimationFrame after first layout;
// await this after render so that update lands inside act
const flushAnimationFrame = ( ) => act( ( ) => new Promise<void>( ( resolve ) => {
  requestAnimationFrame( ( ) => resolve( ) );
} ) );

export { flushAnimationFrame };

// re-export everything
export * from "@testing-library/react-native";

// override render method
export { customRender as render };

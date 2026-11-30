import { render } from "@testing-library/react-native";
import React from "react";

import { AppOrientationProvider } from "../components/Providers/AppOrientationProvider";
import { ChallengeProvider } from "../components/Providers/ChallengeProvider";
import { LanguageContext } from "../components/Providers/LanguageProvider";
import { ObservationProvider } from "../components/Providers/ObservationProvider";
import { SpeciesDetailProvider } from "../components/Providers/SpeciesDetailProvider";
import { UserContext } from "../components/Providers/UserLoginProvider";

const AllTheProviders = ( { children } ) => {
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
          },
        }}
      >
        <AppOrientationProvider value={{}}>
          <SpeciesDetailProvider
            value={{
              id: 1,
              region: {},
              setId: jest.fn(),
              setRegion: jest.fn(),
            }}
          >
            <ChallengeProvider value={{}}>
              <ObservationProvider value={{}}>
                {children}
              </ObservationProvider>
            </ChallengeProvider>
          </SpeciesDetailProvider>
        </AppOrientationProvider>
      </UserContext.Provider>
    </LanguageContext.Provider>
  );
};

const customRender = ( ui, options ) =>
  render( ui, { wrapper: AllTheProviders, ...options } );

// re-export everything
export * from "@testing-library/react-native";

// override render method
export { customRender as render };

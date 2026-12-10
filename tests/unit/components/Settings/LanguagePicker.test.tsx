import React from "react";
import { Alert } from "react-native";
import { fireEvent, render, screen } from "tests/jest-utils";

import type * as LanguageProvider from "../../../../components/Providers/LanguageProvider";
import LanguagePicker from "../../../../components/Settings/LanguagePicker";
import type * as SettingsHelpers from "../../../../utility/settingsHelpers";
import { toggleLanguage } from "../../../../utility/settingsHelpers";

jest.mock( "../../../../utility/settingsHelpers", () => ( {
  ...jest.requireActual<typeof SettingsHelpers>( "../../../../utility/settingsHelpers" ),
  toggleLanguage: jest.fn(),
} ) );

jest.mock( "../../../../components/Providers/LanguageProvider", () => ( {
  ...jest.requireActual<typeof LanguageProvider>( "../../../../components/Providers/LanguageProvider" ),
  useLanguage: jest.fn( () => ( {
    preferredLanguage: "en",
    toggleLanguagePreference: jest.fn(),
  } ) ),
} ) );

const renderPicker = () => {
  render( <LanguagePicker /> );
};

const pickerID = "picker";
const newLanguage = "es";
describe( "LanguagePicker", () => {
  test( "should render correctly", async () => {
    renderPicker();
    await screen.findByTestId( pickerID );
    const picker = screen.getByTestId( pickerID );
    expect( picker ).toBeTruthy();
    expect( screen.getByText( "Use device language settings" ) ).toBeTruthy();
    expect( screen ).toMatchSnapshot();
  } );

  test( "should on iOS open alert on Done pressed but not before", async () => {
    const alertSpy = jest.spyOn( Alert, "alert" );
    renderPicker();
    await screen.findByTestId( pickerID );
    const picker = screen.getByTestId( pickerID );

    // Change language to "es" no alert should be shown
    fireEvent( picker, "onValueChange", newLanguage );
    expect( alertSpy ).not.toHaveBeenCalled();
    // Press done, show confirmation alert
    fireEvent( picker, "onDonePress" );
    expect( alertSpy ).toHaveBeenCalledTimes( 1 );
    // TODO: this works with the iOS picker, but not with the Android one
    // because Platform.OS always returns "ios" in the test environment
  } );

  test( "should call the language change hook with the new language", async () => {
    renderPicker();
    await screen.findByTestId( pickerID );
    const picker = screen.getByTestId( pickerID );

    // Change language to "es" no alert should be shown
    fireEvent( picker, "onValueChange", newLanguage );
    fireEvent( picker, "onDonePress" );

    const alertSpy = jest.spyOn( Alert, "alert" );
    // This is a press of the Confirm button on the Alert
    const confirmButton = alertSpy.mock.calls[0][2]?.[1];
    if ( !confirmButton?.onPress ) {
      throw new Error( "Alert has no Confirm button" );
    }
    confirmButton.onPress( );

    // Expect hook to be called with the new language
    expect( jest.isMockFunction( toggleLanguage ) ).toBeTruthy();
    expect( toggleLanguage ).toBeCalledWith( newLanguage );
  } );

} );

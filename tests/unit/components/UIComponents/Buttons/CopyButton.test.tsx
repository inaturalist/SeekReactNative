import Clipboard from "@react-native-clipboard/clipboard";
import React from "react";
import { Text } from "react-native";
import { fireEvent, render, screen } from "tests/jest-utils";

import CopyButton from "../../../../../components/UIComponents/Buttons/CopyButton";

describe( "CopyButton", () => {
  test( "copies the string to the clipboard when pressed", async () => {
    const handleHighlight = jest.fn();
    render(
      <CopyButton stringToCopy="Danaus plexippus" handleHighlight={handleHighlight}>
        <Text>Monarch</Text>
      </CopyButton>,
    );

    fireEvent.press( await screen.findByText( "Monarch" ) );

    expect( Clipboard.setString ).toHaveBeenCalledWith( "Danaus plexippus" );
    expect( handleHighlight ).toHaveBeenCalled();
  } );
} );

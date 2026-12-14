import React from "react";
import { Text, View } from "react-native";
import { flushAnimationFrame, render, screen } from "tests/jest-utils";

import HorizontalScroll from "../../../../components/UIComponents/HorizontalScroll";

const mockPhotoList = [
    <View key={0} >
        <Text>Item 1</Text>
    </View>,
    <View key={1} >
        <Text>Item 2</Text>
    </View>,
    <View key={2} >
        <Text>Item 3</Text>
    </View>,
];

const containerTestId = "horizontal-scroll";

describe( "HorizontalScroll", () => {
  test( "should render correctly", async () => {
    render( <HorizontalScroll photoList={mockPhotoList} /> );
    await flushAnimationFrame( );
    expect( screen.getByTestId( containerTestId ) ).toBeTruthy( );
    expect( screen ).toMatchSnapshot();
  } );

  test( "should display the first item in props", async () => {
    render( <HorizontalScroll photoList={mockPhotoList} /> );
    await flushAnimationFrame( );
    expect( screen.getByText( "Item 1" ) ).toBeTruthy();
  } );
} );

import { useNavigation, useRoute } from "@react-navigation/native";
import type { PropsWithChildren } from "react";
import React, { useRef } from "react";
import { Platform, ScrollView, StatusBar } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import styles from "../../../styles/uiComponents/scrollWithHeader";
import { useScrollToTop } from "../../../utility/customHooks";
import type { DrawerParamList, DrawerStackScreenProps } from "../../Navigation/types";
import BottomSpacer from "../BottomSpacer";
import Footer from "../Footer";
import Padding from "../Padding";

interface Props extends PropsWithChildren {
  showUploadCard?: boolean;
  footer?: boolean;
}

const ScrollNoHeader = ( { children, showUploadCard, footer = true }: Props ) => {
  const navigation = useNavigation<DrawerStackScreenProps<keyof DrawerParamList>["navigation"]>( );
  const { name } = useRoute<DrawerStackScreenProps<keyof DrawerParamList>["route"]>( );
  const scrollView = useRef<ScrollView>( null );

  useScrollToTop( scrollView, navigation );

  let backgroundColor;

  if ( name === "Home" ) {
    backgroundColor = showUploadCard ? styles.darkGreen : styles.green;
  } else if ( name === "Species" ) {
    backgroundColor = styles.green;
  } else if ( name === "ChallengeDetails" ) {
    backgroundColor = styles.black;
  } else {
    backgroundColor = styles.containerWhite;
  }

  return (
    <SafeAreaView style={[styles.container, backgroundColor]} edges={["top"]}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        ref={scrollView}
        contentContainerStyle={backgroundColor}
        // Required for Announcements webview to work
        pinchGestureEnabled={false}
      >
        {children}
        <Padding />
        {Platform.OS === "ios" && <BottomSpacer />}
      </ScrollView>
      {footer && <Footer />}
    </SafeAreaView>
  );
};

export default ScrollNoHeader;

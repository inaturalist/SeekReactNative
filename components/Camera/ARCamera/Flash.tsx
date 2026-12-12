import React from "react";
import type { CapturePhotoSettings } from "react-native-vision-camera";

import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import TransparentCircleButton from "../../UIComponents/Buttons/TransparentCircleButton";

interface Props {
  toggleFlash: ( ) => void;
  hasFlash?: boolean;
  takePhotoOptions: CapturePhotoSettings;
}

const Flash = ( {
  toggleFlash,
  hasFlash,
  takePhotoOptions,
}: Props ) => {
  if ( !hasFlash ) return null;
  let testID = "";
  let accessibilityHint = "";
  let source;
  switch ( takePhotoOptions.flashMode ) {
    case "on":
      source = icons.flash_on;
      testID = "flash-button-label-flash";
      accessibilityHint = i18n.t( "accessibility.disable_flash" );
      break;
    case "off":
    case "auto":
    case undefined: // auto has no icon of its own, so it shows as off, like no flash mode
      source = icons.flash_off;
      testID = "flash-button-label-flash-off";
      accessibilityHint = i18n.t( "accessibility.enable_flash" );
  }

  return (
    <TransparentCircleButton
      onPress={toggleFlash}
      testID={testID}
      accessibilityLabel={i18n.t( "accessibility.flash" )}
      accessibilityHint={accessibilityHint}
      source={source}
    />
  );
};

export default Flash;

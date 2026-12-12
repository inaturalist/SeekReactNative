import * as React from "react";
import {
  Image,
  ImageBackground,
  TouchableOpacity,
  View,
} from "react-native";
import LinearGradient from "react-native-linear-gradient";

import iconicTaxa from "../../../assets/iconicTaxa";
import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import { colors } from "../../../styles/global";
import { baseTextStyles } from "../../../styles/textStyles";
import { textStyles, viewStyles } from "../../../styles/uiComponents/modals/modalWithGradient";
import StyledText from "../StyledText";

interface Props extends React.PropsWithChildren {
  readonly closeModal: () => void;
  readonly color: string;
  readonly userImage: string;
  readonly originalImage: string | null;
  readonly displayDate?: string | null;
}

const ModalWithGradient = ( {
  children,
  closeModal,
  color,
  userImage,
  originalImage,
  displayDate = null,
}: Props ) => (
  <View style={viewStyles.container}>
    <LinearGradient
      colors={[colors[`${color}GradientDark`], colors[`${color}GradientLight`]]}
      style={viewStyles.header}
    >
      <View style={[viewStyles.headerTextContainer, viewStyles.row]}>
        <StyledText allowFontScaling={false} style={[baseTextStyles.button, textStyles.buttonText]}>
          {color === "green"
            ? i18n.t( "replace_photo.header" ).toLocaleUpperCase()
            : i18n.t( "results.flag" ).toLocaleUpperCase()}
        </StyledText>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={i18n.t( "accessibility.close" )}
          onPress={closeModal}
          style={viewStyles.backButton}
        >
          <Image source={icons.closeWhite} />
        </TouchableOpacity>
      </View>
      <View style={[viewStyles.images, viewStyles.row]}>
        {userImage && <Image
            source={{ uri: userImage }}
            style={viewStyles.imageCell}
          />}
        {color === "green" && (
          <ImageBackground
            source={iconicTaxa[1]} // for cases where uri exists but photo is blank
            style={[viewStyles.imageCell, viewStyles.marginLeft]}
            imageStyle={viewStyles.imageCell}
          >
            {originalImage && <Image
              source={{ uri: originalImage }}
              style={viewStyles.imageCell}
            />}
          </ImageBackground>
        )}
        <View>
          {( color === "gray" && originalImage ) && (
            <Image
              source={{ uri: originalImage }}
              style={[viewStyles.imageCell, viewStyles.marginLeft]}
            />
          )}
          {displayDate && (
            <View style={viewStyles.grayButton}>
              <StyledText style={[baseTextStyles.mediumWhite, textStyles.grayButtonText]}>{displayDate}</StyledText>
            </View>
          )}
        </View>
      </View>
    </LinearGradient>
    <View style={viewStyles.innerContainer}>
      <View style={viewStyles.marginLarge} />
      {children}
      <View style={viewStyles.marginMedium} />
    </View>
  </View>
);

export default ModalWithGradient;

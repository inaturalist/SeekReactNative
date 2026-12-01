import { useNavigation, useRoute } from "@react-navigation/native";
import * as React from "react";
import {
  Image,
  TouchableOpacity,
} from "react-native";

import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import { imageStyles, viewStyles } from "../../../styles/uiComponents/buttons/backArrow";
import type { BackRoute, DrawerParamList, DrawerStackScreenProps, RootStackParamList, RootStackScreenProps } from "../../Navigation/types";

interface Props {
  readonly green?: boolean;
  readonly route?: BackRoute | null;
}

const BackArrow = ( { green = false, route = null }: Props ) => {
  const navigation = useNavigation<RootStackScreenProps<keyof RootStackParamList>["navigation"]>( );
  const { name } = useRoute<RootStackScreenProps<keyof RootStackParamList>["route"] | DrawerStackScreenProps<keyof DrawerParamList>["route"]>( );

  const handlePress = ( ) => {
    if ( route ) {
      navigation.popTo( route );
    } else {
      navigation.goBack();
    }
  };

  return (
    <TouchableOpacity
      accessibilityLabel={i18n.t( "accessibility.back" )}
      accessible
      onPress={handlePress}
      style={[viewStyles.backButton, name === "ChallengeDetails" && viewStyles.challengeDetails]}
    >
      <Image
        source={icons.backButton}
        style={green && imageStyles.green}
      />
    </TouchableOpacity>
  );
};

export default BackArrow;

import { useNavigation } from "@react-navigation/native";
import * as React from "react";
import {
  TouchableOpacity,
  View,
} from "react-native";

import i18n from "../../i18n";
import { baseTextStyles } from "../../styles/textStyles";
import { textStyles, viewStyles } from "../../styles/toasts/badgeToast";
import type { DrawerParamList, DrawerStackScreenProps } from "../Navigation/types";
import { useChallenge } from "../Providers/ChallengeProvider";
import PercentCircle from "../UIComponents/PercentCircle";
import StyledText from "../UIComponents/StyledText";

interface Props {
  readonly challenge: {
    index: number;
    name: string;
    percentComplete: number;
  };
}

const ChallengeToast = ( { challenge }: Props ) => {
  const { setIndex } = useChallenge( );
  const navigation = useNavigation<DrawerStackScreenProps<keyof DrawerParamList>["navigation"]>( );

  const navToChallenge = ( ) => {
    setIndex( challenge.index );
    navigation.navigate( "ChallengeDetails" );
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={navToChallenge}
      style={viewStyles.row}
    >
      <View>
        <StyledText allowFontScaling={false} style={[baseTextStyles.header, textStyles.headerText]}>
          {i18n.t( challenge.name ).toLocaleUpperCase()}
        </StyledText>
        <StyledText allowFontScaling={false} style={[baseTextStyles.body, textStyles.description]}>
          {i18n.t( "banner.challenge_progress" )}
        </StyledText>
        <StyledText allowFontScaling={false} style={[baseTextStyles.toastLink, textStyles.view]}>{i18n.t( "banner.challenge_view" )}</StyledText>
      </View>
      <View style={viewStyles.progress}>
        <PercentCircle challenge={challenge} />
      </View>
    </TouchableOpacity>
  );
};

export default ChallengeToast;

import { useNavigation } from "@react-navigation/native";
import * as React from "react";
import {
  Image,
  TouchableOpacity,
  View,
} from "react-native";

import badges from "../../../assets/badges";
import icons from "../../../assets/icons";
import i18n from "../../../i18n";
import { startChallenge } from "../../../localCollection/challenges";
import type { ChallengePOJO } from "../../../localCollection/types";
import { imageStyles, textStyles, viewStyles } from "../../../styles/challenges/challengeProgress";
import { baseTextStyles } from "../../../styles/textStyles";
import { formatMonthYear } from "../../../utility/dateHelpers";
import type { DrawerStackScreenProps } from "../../Navigation/types";
import { useChallenge } from "../../Providers/ChallengeProvider";
import PercentCircle from "../../UIComponents/PercentCircle";
import StyledText from "../../UIComponents/StyledText";

interface Props {
  readonly challenge: ChallengePOJO;
}

const ChallengeProgressCard = ( { challenge }: Props ) => {
  const { setIndex } = useChallenge( );
  const navigation = useNavigation<DrawerStackScreenProps<"Challenges">["navigation"]>( );
  const {
    name,
    availableDate,
    percentComplete,
    startedDate,
    index,
    earnedIconName,
  } = challenge;
  let rightIcon;

  let leftIcon;

  if ( startedDate && percentComplete === 100 ) {
    leftIcon = badges[earnedIconName ?? ""];
  } else {
    leftIcon = badges.badge_empty;
  }

  const navToChallengeDetails = ( ) => {
    setIndex( index );
    navigation.navigate( "ChallengeDetails" );
  };

  const beginChallenge = async ( ) => {
    await startChallenge( index );
    navToChallengeDetails( );
  };

  if ( percentComplete === 100 ) {
    rightIcon = <Image source={icons.completed} />;
  } else if ( startedDate && percentComplete !== 100 ) {
    rightIcon = <PercentCircle challenge={challenge} />;
  } else {
    rightIcon = (
      <StyledText
        accessibilityLabel={`${i18n.t( "challenges.start_now" )}${name}`}
        accessible
        allowFontScaling={false}
        onPress={beginChallenge}
        style={[baseTextStyles.challengeItemButton, textStyles.startText]}
      >
        {i18n.t( "challenges.start_now" ).toLocaleUpperCase( )}
      </StyledText>
    );
  }

  return (
    <TouchableOpacity
      accessibilityRole="button"
      testID={`challenge-card-${name}`}
      onPress={navToChallengeDetails}
      style={[viewStyles.card, viewStyles.row]}
    >
      <Image source={leftIcon} style={imageStyles.challengeBadgeIcon} />
      <View style={viewStyles.textContainer}>
        <StyledText style={[baseTextStyles.challengeItemTitle, textStyles.titleText]}>
          {i18n.t( name ).toLocaleUpperCase( ).replace( /(- |-)/g, "-\n" )}
        </StyledText>
        <StyledText style={[baseTextStyles.regular, textStyles.messageText]}>
          {challenge.sponsorName}
          {" - "}
          {availableDate && formatMonthYear( availableDate )}
        </StyledText>
      </View>
      <View style={viewStyles.startButton}>
        {rightIcon}
      </View>
    </TouchableOpacity>
  );
};

export default ChallengeProgressCard;

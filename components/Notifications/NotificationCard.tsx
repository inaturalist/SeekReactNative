import { useNavigation } from "@react-navigation/native";
import * as React from "react";
import type {
  ImageSourcePropType } from "react-native";
import {
  Image,
  TouchableOpacity,
  View,
} from "react-native";

import badges from "../../assets/badges";
import notifications from "../../assets/notifications";
import i18n from "../../i18n";
import { markNotificationAsSeen } from "../../localCollection/notifications";
import type { NotificationPOJO } from "../../localCollection/types";
import { imageStyles, textStyles, viewStyles } from "../../styles/notifications";
import { baseTextStyles } from "../../styles/textStyles";
import challengesDict from "../../utility/dictionaries/challengesDict";
import type { DrawerStackScreenProps } from "../Navigation/types";
import { useChallenge } from "../Providers/ChallengeProvider";
import StyledText from "../UIComponents/StyledText";

interface Props {
  readonly item: NotificationPOJO;
}

const NotificationCard = ( { item }: Props ) => {
  const { setIndex } = useChallenge( );
  const navigation = useNavigation<DrawerStackScreenProps<"Notifications">["navigation"]>( );

  let image: ImageSourcePropType | undefined = item.iconName ? notifications[item.iconName] : undefined;

  if ( item.title === "notifications.challenge_completed" ) {
    const challenges = Object.keys( challengesDict ).map( challenge => challengesDict[challenge] );
    const completed = item.challengeIndex != null ? challenges[item.challengeIndex] : undefined;
    image = completed && badges[completed.earnedIconName];
  }

  const goToNotification = () => {
    if ( item.nextScreen === "ChallengeDetails" ) {
      setIndex( item.challengeIndex ?? null );
    }
    if ( item.seen === false ) {
      markNotificationAsSeen( item.index );
    }
    navigation.navigate( item.nextScreen );
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={goToNotification}
      style={[viewStyles.card, viewStyles.row]}
    >
      <Image source={image} style={imageStyles.image} />
      <View style={viewStyles.textContainer}>
        <StyledText style={[baseTextStyles.bodyMedium, textStyles.titleText]}>
          {i18n.t( item.title )}
        </StyledText>
        <StyledText style={baseTextStyles.bodySmall}>
          {i18n.t( item.message )}
        </StyledText>
      </View>
      {!item.seen && <View testID="unseen-notification-dot" style={viewStyles.greenDot} />}
    </TouchableOpacity>
  );
};

export default NotificationCard;

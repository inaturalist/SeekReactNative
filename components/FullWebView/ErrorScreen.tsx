import * as React from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { TokenError } from "../../api/jwt";
import i18n from "../../i18n";
import { textStyles, viewStyles } from "../../styles/camera/error";
import { baseTextStyles } from "../../styles/textStyles";
import GreenHeader from "../UIComponents/GreenHeader";
import StyledText from "../UIComponents/StyledText";

interface Props {
  // timeout has no message here
  readonly error: TokenError["type"];
  readonly number?: number | null;
}

const ErrorScreen = ( { error, number }: Props ) => {
  let errorText;

  if ( error === "downtime" ) {
    errorText = number
      ? i18n.t( "results.error_downtime_plural", { count: number } )
      : i18n.t( "post_to_inat_card.error_downtime_a_few_hours" );
  } else if ( error === "login" ) {
    errorText = i18n.t( "post_to_inat_card.error_login" );
  }

  return (
    <SafeAreaView style={viewStyles.container} edges={["top"]}>
      <GreenHeader />
      <View style={viewStyles.textContainer}>
        <StyledText style={[baseTextStyles.emptyStateWhite, textStyles.errorText]}>{errorText}</StyledText>
      </View>
    </SafeAreaView>
  );
};

export default ErrorScreen;

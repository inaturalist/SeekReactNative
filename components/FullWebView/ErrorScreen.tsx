import * as React from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import i18n from "../../i18n";
import { textStyles, viewStyles } from "../../styles/camera/error";
import { baseTextStyles } from "../../styles/textStyles";
import type { TokenError } from "../../utility/tokenHelpers";
import GreenHeader from "../UIComponents/GreenHeader";
import StyledText from "../UIComponents/StyledText";

interface Props {
  // timeout has no message here
  readonly error: "image" | "taxaInfo" | TokenError["error"]["type"];
  readonly number?: number | null;
}

const ErrorScreen = ( { error, number }: Props ) => {
  let errorText;

  // TODO: Audit which ones are actually still used, since error has been deleted from ObsProvider
  if ( error === "image" ) {
    errorText = i18n.t( "results.error_image" );
  } else if ( error === "taxaInfo" ) {
    errorText = i18n.t( "results.error_species" );
  } else if ( error === "downtime" ) {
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

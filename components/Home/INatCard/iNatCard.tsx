import React from "react";
import { View } from "react-native";

import { viewStyles } from "../../../styles/home/inatCard";
import { loadedOr } from "../../../utility/asyncResult";
import { useAppOrientation } from "../../Providers/AppOrientationProvider";
import { useUser } from "../../Providers/UserLoginProvider";
import GreenText from "../../UIComponents/GreenText";
import useLatestChallenge from "../Challenges/hooks/challengeCardHooks";
import INatCardLoggedIn from "./iNatCardLoggedIn";
import INatCardLoggedOut from "./iNatCardLoggedOut";

const INatCard = ( ) => {
  const { login } = useUser( );
  const { isLandscape } = useAppOrientation( );
  const challenge = loadedOr( useLatestChallenge( ), null );

  return (
    <View
      style={[
        viewStyles.container,
        challenge && viewStyles.topMarginWithChallenge,
      ]}
    >
      <View style={viewStyles.headerPadding}>
        <GreenText text="about_inat.inaturalist" />
      </View>
      <View style={isLandscape && viewStyles.landscapeContainerRestrictedWidth}>
        {login ? <INatCardLoggedIn /> : <INatCardLoggedOut challenge={!!challenge} />}
      </View>
    </View>
  );
};

export default INatCard;

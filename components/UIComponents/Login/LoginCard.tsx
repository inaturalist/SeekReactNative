import * as React from "react";
import { View } from "react-native";

import { viewStyles } from "../../../styles/iNaturalist/iNatStats";
import { useUser } from "../../Providers/UserLoginProvider";
import INatLogin from "./iNatLogin";
import INatSignOut from "./iNatSignOut";

const LoginCard = ( ) => {
  const { login } = useUser( );

  return (
    <View style={viewStyles.textContainer}>
      {login ? <INatSignOut /> : <INatLogin />}
    </View>
  );
};

export default LoginCard;

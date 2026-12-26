
import * as React from "react";
import {
  Image,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import type { TokenError } from "../../api/jwt";
import { fetchJSONWebToken } from "../../api/jwt";
import icons from "../../assets/icons";
import i18n from "../../i18n";
import { textStyles, viewStyles } from "../../styles/fullWebView/fullWebView";
import { baseTextStyles } from "../../styles/textStyles";
import type { AsyncResult } from "../../types/asyncResult";
import { fetchAccessToken, removeAccessToken } from "../../utility/deviceSettings";
import createUserAgent from "../../utility/userAgent";
import type { RootStackScreenProps } from "../Navigation/types";
import { useUser } from "../Providers/UserLoginProvider";
import StyledText from "../UIComponents/StyledText";
import ErrorScreen from "./ErrorScreen";

interface Props {
  navigation: RootStackScreenProps<"Wikipedia" | "FullAnnouncement">["navigation"];
  headerText: string;
  uri: string;
  loggedIn?: boolean;
}

const FullWebView = ( { navigation, headerText, uri, loggedIn }: Props ) => {
  const navBack = () => navigation.goBack();
  const { updateLogin } = useUser( );

  const [token, setToken] = React.useState<AsyncResult<string | undefined, TokenError>>( { status: "loading" } );

  React.useEffect( ( ) => {
    let current = true;
    async function fetchData( ) {
      const login = await fetchAccessToken();
      const jwt = await fetchJSONWebToken( login );
      if ( !current ) {
        return;
      }
      setToken( jwt );
    }
    void fetchData();
    return ( ) => {
      current = false;
    };
  }, [] );

  let source: {
    uri: string;
    headers?: {
      Authorization: string;
    };
  } = { uri };

  if ( loggedIn && token.status === "loaded" && token.data ) {
    source = {
      ...source,
      headers: {
        Authorization: token.data,
      },
    };
  }

  React.useEffect( ( ) => {
    const unsubscribe = navigation.addListener( "blur", async ( ) => {
      // Log out user if they navigate away from the webview and the server no longer accepts their login,
      // because they can delete their account there. Stay logged in when the server can't be asked.
      const login = await fetchAccessToken();
      const jwt = await fetchJSONWebToken( login );
      if ( jwt.status === "failed" && jwt.error.isLoginRejected ) {
        const loggedOut = await removeAccessToken( );
        if ( loggedOut !== false ) {
          await updateLogin( );
        }
      }
    } );

    return unsubscribe;
  }, [navigation, updateLogin] );

  const renderWebview = ( ) => {
    if ( loggedIn ) {
      if ( token.status === "failed" ) {
        return <ErrorScreen error={token.error.type} number={token.error.numOfHours} />;
      }
      // the server gives no token to a user it doesn't know
      if ( token.status === "loading" || !token.data ) {
        return null;
      }
    }
    return (
      <WebView startInLoadingState source={source} userAgent={createUserAgent()} />
    );
  };

  return (
    <SafeAreaView style={viewStyles.container} edges={["top"]}>
      <View style={viewStyles.header}>
        <StyledText style={[baseTextStyles.button, textStyles.text]}>{headerText}</StyledText>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={i18n.t( "accessibility.close" )}
          onPress={navBack}
          style={viewStyles.back}
        >
          <Image source={icons.closeWhite} />
        </TouchableOpacity>
      </View>
      {renderWebview()}
      <View style={viewStyles.bottom} />
    </SafeAreaView>
  );
};

export default FullWebView;

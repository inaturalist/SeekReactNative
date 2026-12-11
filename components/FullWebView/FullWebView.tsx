
import * as React from "react";
import {
  Image,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import icons from "../../assets/icons";
import i18n from "../../i18n";
import { textStyles, viewStyles } from "../../styles/fullWebView/fullWebView";
import { baseTextStyles } from "../../styles/textStyles";
import { fetchAccessToken, removeAccessToken } from "../../utility/deviceSettings";
import type { TokenError } from "../../utility/tokenHelpers";
import { fetchJSONWebToken } from "../../utility/tokenHelpers";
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

  const [token, setToken] = React.useState<string | TokenError | undefined>();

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
    fetchData();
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

  if ( loggedIn && typeof token === "string" ) {
    source = {
      ...source,
      headers: {
        Authorization: token,
      },
    };
  }

  React.useEffect( ( ) => {
    const unsubscribe = navigation.addListener( "blur", async ( ) => {
      // Log out user if they navigate away from the webview and checking
      // if server does no longer send back a token
      const login = await fetchAccessToken();
      const jwt = await fetchJSONWebToken( login );
      if ( jwt && typeof jwt !== "string" ) {
        const loggedOut = await removeAccessToken( );
        if ( loggedOut !== false ) {
          updateLogin( );
        }
      }
    } );

    return unsubscribe;
  }, [navigation, updateLogin] );

  const renderWebview = ( ) => {
    if ( loggedIn ) {
      // undefined before fetching the token
      if ( !token ) {
        return null;
      }
      // token is an object if there was an error
      if ( token && typeof token === "object" ) {
        return <ErrorScreen error={token.error.type} number={token.error.numOfHours} />;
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

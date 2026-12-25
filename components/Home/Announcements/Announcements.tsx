import makeWebshell, {
  ForceElementSizeFeature,
  ForceResponsiveViewportFeature,
  HandleHTMLDimensionsFeature,
  HandleLinkPressFeature,
  useAutoheight,
} from "@formidable-webview/webshell";
import { useNetInfo } from "@react-native-community/netinfo";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

import { dismissAnnouncement, searchAnnouncements } from "../../../api/announcements";
import type { TokenError } from "../../../api/jwt";
import { fetchJSONWebToken } from "../../../api/jwt";
import type { ApiAnnouncement } from "../../../api/types";
import i18n from "../../../i18n";
import { textStyles, viewStyles } from "../../../styles/home/announcements";
import { baseTextStyles } from "../../../styles/textStyles";
import type { ApiError, AsyncResult, SettledResult } from "../../../types/asyncResult";
import { keepLoaded, loadedOr, settleApi } from "../../../utility/asyncResult";
import { fetchAccessToken } from "../../../utility/deviceSettings";
import type { DrawerStackScreenProps } from "../../Navigation/types";
import { useUser } from "../../Providers/UserLoginProvider";
import GreenButton from "../../UIComponents/Buttons/GreenButton";
import StyledText from "../../UIComponents/StyledText";

const Webshell = makeWebshell(
  WebView,
  new HandleLinkPressFeature( { preventDefault: true } ),
  new HandleHTMLDimensionsFeature(),
  new ForceResponsiveViewportFeature( { maxScale: 1 } ),
  new ForceElementSizeFeature( {
    target: "body",
    heightValue: "auto",
    widthValue: "auto",
  } )
);

const AutoheightWebView = ( webshellProps: React.ComponentProps<typeof Webshell> ) => {
  const { autoheightWebshellProps } = useAutoheight( {
    webshellProps,
  } );
  return <Webshell {...autoheightWebshellProps} />;
};


type AnnouncementsError = ApiError | TokenError;

const fetchApiToken = async ( ): Promise<SettledResult<string, TokenError>> => {
  const token = await fetchJSONWebToken( await fetchAccessToken( ) );
  // the server gives no token to a user it doesn't know
  if ( token.status === "failed" ) { return token; }
  return token.data ? { status: "loaded", data: token.data } : { status: "failed", error: { type: "login" } };
};

const loadAnnouncements = async ( locale: string ): Promise<SettledResult<ApiAnnouncement[], AnnouncementsError>> => {
  const token = await fetchApiToken( );
  if ( token.status === "failed" ) { return token; }
  const params = {
    fields: "body,dismissible,start,end,placement",
    placement: "mobile",
    locale,
    per_page: 20,
  };
  return settleApi( searchAnnouncements( params, { api_token: token.data } ).then( ( { results } ) => (
    // TODO: .then also returns total_results; if > results, should we paginate and get more?
    // Array of { id, body, dismissible }
    results
      // Filter by placement on mobile home screen
      .filter( ( r ) => r.placement === "mobile/home" )
      // Sort by start date, oldest first
      .sort( ( a, b ) => new Date( a.start ).getTime( ) - new Date( b.start ).getTime( ) )
  ) ), "announcements" );
};

const Announcements = ( ) => {
  const [result, setAnnouncements] = React.useState<AsyncResult<ApiAnnouncement[], AnnouncementsError>>( { status: "loading" } );
  // TODO: handle error
  const announcements = loadedOr( result, [] );

  const netInfo = useNetInfo();
  const { isConnected } = netInfo;

  const navigation = useNavigation<DrawerStackScreenProps<"Home">["navigation"]>( );

  const onLinkPress = ( target: { uri: string } ) => {
    navigation.navigate( "FullAnnouncement", { uri: target.uri } );
  };

  const locale = i18n.locale;

  const fetchAnnouncements = useCallback( ( ) => {
    loadAnnouncements( locale ).then( ( next ) => setAnnouncements( keepLoaded( next ) ) );
  }, [locale] );

  const { userProfile } = useUser( );

  const { login } = userProfile || {
    login: null,
  };

  useEffect( ( ) => {
    // If not online or not logged in, don't fetch announcements
    if ( !isConnected || !login ) {
      return;
    }
    fetchAnnouncements();
  }, [isConnected, login, locale, fetchAnnouncements] );


  const showCard = isConnected && announcements.length > 0 && !!userProfile;
  if ( !showCard ) {
    return null;
  }

  const topAnnouncement = announcements[0];
  const { id, dismissible, body } = topAnnouncement;

  const dismiss = async ( ) => {
    const token = await fetchApiToken( );
    if ( token.status === "failed" ) { return; }
    dismissAnnouncement( { id }, { api_token: token.data } )
      .then( ( ) => {
        // Optimistically remove the announcement from the list in state
        const newAnnouncements = announcements.filter( ( a ) => a.id !== id );
        setAnnouncements( { status: "loaded", data: newAnnouncements } );

        // Refetch announcements
        fetchAnnouncements();
      } )
      .catch( ( err: unknown ) => {
        // TODO: handle error
        console.log( err, "err dismissing announcement" );
      } );
  };

  return (
    <View style={viewStyles.whiteContainer} testID="announcements-container">
      <StyledText style={[baseTextStyles.header, textStyles.header]}>
        {i18n.t( "announcements.header" ).toLocaleUpperCase()}
      </StyledText>
      <AutoheightWebView
        onDOMLinkPress={onLinkPress}
        originWhitelist={["*"]}
        source={{ html: body }}
        scrollEnabled={false}
        testID="announcements-webview"
      />
      {dismissible && (
        <>
          <View style={viewStyles.marginGreenButtonLarge} />
          <GreenButton text="announcements.dismiss" handlePress={dismiss} />
        </>
      )}
      <View style={viewStyles.marginBottom} />
    </View>
  );
};

export default Announcements;

import { useNavigation, useRoute } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import {
  Image,
  ImageBackground,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Realm from "realm";

import backgrounds from "../../assets/backgrounds";
import icons from "../../assets/icons";
import logos from "../../assets/logos";
import i18n from "../../i18n";
import realmConfig from "../../models";
import NotificationRealm from "../../models/NotificationRealm";
import { colors } from "../../styles/global";
import { imageStyles, viewStyles } from "../../styles/uiComponents/footer";
import type { DrawerParamList, DrawerStackScreenProps } from "../Navigation/types";

const Footer = () => {
  let challenge;
  const navigation = useNavigation<DrawerStackScreenProps<keyof DrawerParamList>["navigation"]>( );
  const route = useRoute<DrawerStackScreenProps<keyof DrawerParamList>["route"]>( );
  const [notifications, setNotifications] = useState( false );

  if ( route.name === "Challenges" || route.name === "ChallengeDetails" ) {
    challenge = true;
  }

  useEffect( () => {
    let isCurrent = true;
    const fetchNotifications = () => {
      Realm.open( realmConfig ).then( ( realm ) => {
        const newNotifications = realm.objects( NotificationRealm ).filtered( "viewed == false" ).length;
        if ( !isCurrent ) { return; }
        if ( newNotifications > 0 ) {
          setNotifications( true );
        } else {
          setNotifications( false );
        }
      } ).catch( () => {
        console.log( "[DEBUG] Failed to fetch notifications: " );
      } );
    };

    const unsubscribe = navigation.addListener( "focus", () => {
      fetchNotifications();
    } );

    return () => {
      isCurrent = false;
      unsubscribe();
    };
  }, [navigation] );

  const navToDrawer = ( ) => {
    navigation.openDrawer( );
  };

  return (
    <SafeAreaView style={viewStyles.safeArea} edges={["right", "left", "bottom"]}>
      <ImageBackground source={backgrounds.navBar} style={viewStyles.container}>
        <View style={[viewStyles.navbar, viewStyles.row, viewStyles.shadow]}>
          <TouchableOpacity
            accessibilityLabel={i18n.t( "accessibility.menu" )}
            accessible
            onPress={navToDrawer}
            style={viewStyles.leftIcon}
          >
            <Image source={icons.hamburger} />
          </TouchableOpacity>
          <TouchableOpacity
            testID="openCameraButton"
            accessibilityLabel={i18n.t( "accessibility.camera" )}
            accessible
            onPress={() => navigation.navigate( "Camera" )}
            style={viewStyles.camera}
          >
            <Image source={icons.cameraGreen} style={viewStyles.cameraImage} />
          </TouchableOpacity>
          {challenge ? (
            <TouchableOpacity
              accessibilityLabel={i18n.t( "accessibility.iNatStats" )}
              accessible
              onPress={() => navigation.navigate( "iNatStats" )}
              style={viewStyles.rightIcon}
            >
              <Image source={logos.bird} tintColor={colors.seekForestGreen} style={imageStyles.bird} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              accessibilityLabel={i18n.t( "accessibility.notifications" )}
              accessible
              onPress={() => navigation.navigate( "Notifications" )}
              style={viewStyles.notificationPadding}
            >
              <Image source={notifications ? icons.notifications : icons.notificationsInactive} />
            </TouchableOpacity>
          )}
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
};

export default Footer;

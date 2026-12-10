import { useNavigation, useScrollToTop } from "@react-navigation/native";
import type { FlashListRef } from "@shopify/flash-list";
import { FlashList } from "@shopify/flash-list";
import React, { useEffect, useRef } from "react";
import { View } from "react-native";

import type NotificationRealm from "../../models/NotificationRealm";
import { viewStyles } from "../../styles/notifications";
import { markNotificationsAsViewed } from "../../utility/notificationHelpers";
import type { DrawerStackScreenProps } from "../Navigation/types";
import BottomSpacer from "../UIComponents/BottomSpacer";
import EmptyState from "../UIComponents/EmptyState";
import Padding from "../UIComponents/Padding";
import ViewWithHeader from "../UIComponents/Screens/ViewWithHeader";
import useFetchNotifications from "./hooks/notificationHooks";
import NotificationCard from "./NotificationCard";

const NotificationsScreen = ( ) => {
  const navigation = useNavigation<DrawerStackScreenProps<"Notifications">["navigation"]>( );
  const scrollView = useRef<FlashListRef<NotificationRealm>>( null );
  const notifications = useFetchNotifications( );

  useScrollToTop( scrollView );

  useEffect( ( ) => {
    const unsubscribe = navigation.addListener( "focus", ( ) => {
      markNotificationsAsViewed( );
    } );

    return unsubscribe;
  }, [navigation] );

  const renderItem = ( { item }: { item: NotificationRealm } ) => <NotificationCard item={item} />;
  const showEmptyList = ( ) => <EmptyState />;
  const renderItemSeparator = ( ) => <View style={viewStyles.divider} />;
  const renderFooter = ( ) => (
    <>
      <Padding />
      <BottomSpacer />
    </>
  );
  const extractKey = ( item: NotificationRealm, index: number ) => String( item ) + index;

  return (
    <ViewWithHeader testID="notifications-screen-container" header="notifications.header">
      <FlashList
        ref={scrollView}
        contentContainerStyle={viewStyles.containerWhite}
        style={viewStyles.containerWhite}
        data={notifications}
        keyExtractor={extractKey}
        ListFooterComponent={renderFooter}
        renderItem={renderItem}
        ListEmptyComponent={showEmptyList}
        ItemSeparatorComponent={renderItemSeparator}
      />
    </ViewWithHeader>
  );
};

export default NotificationsScreen;

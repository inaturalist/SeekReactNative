import { useEffect, useState } from "react";
import Realm from "realm";

import realmConfig from "../../../models";
import type { NotificationScreen } from "../../../utility/dictionaries/notificationDict";

export interface Notification {
  title: string;
  message: string;
  iconName?: string;
  nextScreen: NotificationScreen;
  challengeIndex?: number;
  index: number;
  seen: boolean;
  viewed: boolean;
}
const useFetchNotifications = ( ) => {
  const [notifications, setNotifications] = useState<Notification[]>( [] );

  useEffect( ( ) => {
    const fetchNotifications = async ( ) => {
      try {
        const realm = await Realm.open( realmConfig );
        const notificationList = realm.objects( "NotificationRealm" ).sorted( "index", true );
        setNotifications( notificationList );
      } catch ( e ) {
        console.log( e, "couldn't open realm: notifications" );
      }
    };
    fetchNotifications( );
  }, [] );

  return notifications;
};

export default useFetchNotifications;

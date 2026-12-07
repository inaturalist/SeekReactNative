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
        // NotificationRealm declares no fields yet, so the model class would type nothing.
        // Kept as live objects, not POJOs: tapping a card marks it seen in Realm and the dot reads item.seen.
        const notificationList = realm.objects<Notification>( "NotificationRealm" ).sorted( "index", true );
        setNotifications( Array.from( notificationList ) );
      } catch ( e ) {
        console.log( e, "couldn't open realm: notifications" );
      }
    };
    fetchNotifications( );
  }, [] );

  return notifications;
};

export default useFetchNotifications;

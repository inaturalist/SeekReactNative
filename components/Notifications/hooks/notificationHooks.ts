import { useEffect, useState } from "react";
import Realm from "realm";

import realmConfig from "../../../models";
import NotificationRealm from "../../../models/NotificationRealm";

const useFetchNotifications = ( ) => {
  const [notifications, setNotifications] = useState<NotificationRealm[]>( [] );

  useEffect( ( ) => {
    const fetchNotifications = async ( ) => {
      try {
        const realm = await Realm.open( realmConfig );
        // Kept as live objects, not POJOs: tapping a card marks it seen in Realm and the dot reads item.seen.
        const notificationList = realm.objects( NotificationRealm ).sorted( "index", true );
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

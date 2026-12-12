import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";

import { notifications as fetchNotifications } from "../../../localCollection/notifications";
import type { NotificationPOJO } from "../../../models/NotificationRealm";

const useFetchNotifications = ( ) => {
  const [notifications, setNotifications] = useState<NotificationPOJO[]>( [] );

  // refetched on focus so a notification tapped (and marked seen) loses its dot when the user comes back
  useFocusEffect( useCallback( ( ) => {
    let isCurrent = true;
    fetchNotifications( ).then( ( list ) => {
      if ( isCurrent ) { setNotifications( list ); }
    } ).catch( ( e ) => {
      console.log( e, "couldn't open realm: notifications" );
    } );
    return ( ) => {
      isCurrent = false;
    };
  }, [] ) );

  return notifications;
};

export default useFetchNotifications;

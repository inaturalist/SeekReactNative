import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";

import { notifications as fetchNotifications } from "../../../localCollection/notifications";
import type { NotificationPOJO } from "../../../localCollection/types";
import type { AsyncResult, LocalCollectionError } from "../../../types/asyncResult";
import { keepLoaded, settleLocal } from "../../../utility/asyncResult";

const useFetchNotifications = ( ): AsyncResult<NotificationPOJO[], LocalCollectionError> => {
  const [notifications, setNotifications] = useState<AsyncResult<NotificationPOJO[], LocalCollectionError>>( { status: "loading" } );

  // refetched on focus so a notification tapped (and marked seen) loses its dot when the user comes back
  useFocusEffect( useCallback( ( ) => {
    let isCurrent = true;
    void settleLocal( fetchNotifications( ), "notifications" ).then( ( result ) => {
      if ( isCurrent ) { setNotifications( keepLoaded( result ) ); }
    } );
    return ( ) => {
      isCurrent = false;
    };
  }, [] ) );

  return notifications;
};

export default useFetchNotifications;

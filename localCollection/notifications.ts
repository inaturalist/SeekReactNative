import Realm from "realm";

import realmConfig from "../models";
import type { NotificationPOJO } from "../models/NotificationRealm";
import NotificationRealm, { notificationToPOJO } from "../models/NotificationRealm";

// newest first
const notifications = async ( ): Promise<NotificationPOJO[]> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( NotificationRealm ).sorted( "index", true ).map( notificationToPOJO );
};

// whether a notification arrived since the user last opened the notifications screen
const hasUnviewedNotifications = async ( ): Promise<boolean> => {
  const realm = await Realm.open( realmConfig );
  return realm.objects( NotificationRealm ).filtered( "viewed == false" ).length > 0;
};

export {
  hasUnviewedNotifications,
  notifications,
};

import Realm from "realm";

import realmConfig from "../models";
import type { NotificationPOJO } from "../models/NotificationRealm";
import NotificationRealm, { notificationToPOJO } from "../models/NotificationRealm";
import notificationDict from "../utility/dictionaries/notificationDict";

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

const createNotification = ( type: string, challengeIndex?: number ) => {
  Realm.open( realmConfig ).then( ( realm ) => {
    const allNotifications = realm.objects( NotificationRealm );

    realm.write( () => {
      const newNotification = notificationDict[type];
      realm.create( NotificationRealm, {
        title: newNotification.title,
        message: newNotification.message,
        iconName: newNotification.iconName,
        nextScreen: newNotification.nextScreen,
        challengeIndex,
        index: allNotifications.length,
        seen: false,
        viewed: false,
      } );
    } );
  } ).catch( ( err ) => {
    console.log( "[DEBUG] Failed to create notification: ", err );
  } );
};

const markNotificationAsSeen = ( index: number ) => {
  Realm.open( realmConfig ).then( ( realm ) => {
    const notification = realm.objects( NotificationRealm ).filtered( "index == $0", index )[0];
    realm.write( () => {
      notification.seen = true;
    } );
  } ).catch( ( err ) => {
    console.log( "[DEBUG] Failed to create notification: ", err );
  } );
};

const markNotificationsAsViewed = () => {
  // mark all notifications viewed when a user navigates to Notification Screen
  Realm.open( realmConfig ).then( ( realm ) => {
    realm.objects( NotificationRealm ).forEach( ( notification ) => {
      // past notifications will not have this object key
      if ( notification.viewed === false ) {
        realm.write( () => {
          notification.viewed = true;
        } );
      }
    } );
  } ).catch( ( err ) => {
    console.log( "[DEBUG] Failed to create notification: ", err );
  } );
};

// for the challenges setup, which already holds the realm open in a write
const isDuplicateNotification = ( realm: Realm, i: number ): boolean => realm.objects( NotificationRealm )
  .filtered( "title == $0 AND challengeIndex == $1", "notifications.new_challenge", i ).length > 0;

export {
  createNotification,
  hasUnviewedNotifications,
  isDuplicateNotification,
  markNotificationAsSeen,
  markNotificationsAsViewed,
  notifications,
};

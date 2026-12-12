import type { ObjectSchema } from "realm";
import Realm from "realm";

import type { NotificationScreen } from "../../utility/dictionaries/notificationDict";

class NotificationRealm extends Realm.Object<NotificationRealm> {
  declare title: string;
  declare message: string;
  declare iconName: string | null;
  declare nextScreen: NotificationScreen;
  declare challengeIndex: number | null;
  declare index: number;
  declare seen: boolean;
  declare viewed: boolean;

  static schema: ObjectSchema = {
    name: "NotificationRealm",
    primaryKey: "index",
    properties: {
      title: { type: "string", default: "" },
      message: { type: "string", default: "" },
      iconName: "string?",
      nextScreen: { type: "string", default: "" },
      challengeIndex: { type: "int", optional: true, default: 0 },
      index: { type: "int", default: 0 },
      seen: { type: "bool", default: false },
      // this is true so past notifications don't show as unviewed
      // it will be marked false when new notification is created
      viewed: { type: "bool", default: true },
    },
  };
}

const notificationToPOJO = ( notification: NotificationRealm ) => ( {
  title: notification.title,
  message: notification.message,
  iconName: notification.iconName,
  nextScreen: notification.nextScreen,
  challengeIndex: notification.challengeIndex,
  index: notification.index,
  seen: notification.seen,
  viewed: notification.viewed,
} );

type NotificationPOJO = ReturnType<typeof notificationToPOJO>;

export default NotificationRealm;
export type { NotificationPOJO };
export { notificationToPOJO };

import type { ObjectSchema } from "realm";
import Realm from "realm";

class ReviewRealm extends Realm.Object<ReviewRealm> {
  declare date: Date;
  declare timesSeen: number;

  static schema: ObjectSchema = {
    name: "ReviewRealm",
    properties: {
      date: "date",
      timesSeen: { type: "int", default: 0 },
    },
  };
}

export default ReviewRealm;

import type { ObjectSchema } from "realm";
import Realm from "realm";

class ReviewRealm extends Realm.Object<ReviewRealm> {
  date!: Date;
  timesSeen!: number;

  static schema: ObjectSchema = {
    name: "ReviewRealm",
    properties: {
      date: "date",
      timesSeen: { type: "int", default: 0 },
    },
  };
}

export default ReviewRealm;

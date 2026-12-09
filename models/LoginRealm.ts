import type { ObjectSchema } from "realm";
import Realm from "realm";

class LoginRealm extends Realm.Object<LoginRealm> {
  declare loginToken: string | null;
  declare username: string | null;
  declare profilePhoto: string | null;
  declare isAdmin: boolean;
  declare observationCount: number;

  static schema: ObjectSchema = {
    name: "LoginRealm",
    properties: {
      loginToken: "string?",
      username: "string?",
      profilePhoto: "string?",
      isAdmin: { type: "bool", default: false },
      observationCount: { type: "int", default: 0 },
    },
  };
}

export default LoginRealm;

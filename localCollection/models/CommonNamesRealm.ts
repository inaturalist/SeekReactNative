import type { ObjectSchema } from "realm";
import Realm from "realm";

class CommonNamesRealm extends Realm.Object<CommonNamesRealm> {
  declare taxon_id: number;
  declare locale: string;
  declare name: string;

  static schema: ObjectSchema = {
    name: "CommonNamesRealm",
    properties: {
      taxon_id: "int",
      locale: "string",
      name: "string",
    },
  };
}

export default CommonNamesRealm;

import type { ObjectSchema } from "realm";
import Realm from "realm";

class CommonNamesRealm extends Realm.Object<CommonNamesRealm> {
  taxon_id!: number;
  locale!: string;
  name!: string;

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

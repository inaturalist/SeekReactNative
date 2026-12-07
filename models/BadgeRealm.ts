import type { ObjectSchema } from "realm";
import Realm from "realm";

class BadgeRealm extends Realm.Object<BadgeRealm> {
  name!: string;
  intlName!: string;
  earned!: boolean;
  earnedDate!: Date | null;
  iconicTaxonName!: string | null;
  iconicTaxonId!: number;
  count!: number;
  earnedIconName!: string | null;
  infoText!: string | null;
  index!: number;

  static schema: ObjectSchema = {
    name: "BadgeRealm",
    primaryKey: "name",
    properties: {
      name: { type: "string", default: "" },
      intlName: { type: "string", default: "" },
      earned: { type: "bool", default: false },
      earnedDate: "date?",
      iconicTaxonName: "string?",
      iconicTaxonId: { type: "int", default: 0 },
      count: { type: "int", default: 0 },
      earnedIconName: "string?",
      infoText: "string?",
      index: { type: "int", default: 0 },
    },
  };
}

export default BadgeRealm;

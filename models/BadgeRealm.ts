import type { ObjectSchema } from "realm";
import Realm from "realm";

class BadgeRealm extends Realm.Object<BadgeRealm> {
  declare name: string;
  declare intlName: string;
  declare earned: boolean;
  declare earnedDate: Date | null;
  declare iconicTaxonName: string | null;
  declare iconicTaxonId: number;
  declare count: number;
  declare earnedIconName: string | null;
  declare infoText: string | null;
  declare index: number;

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

const badgeToPOJO = ( badge: BadgeRealm ) => ( {
  name: badge.name,
  intlName: badge.intlName,
  earned: badge.earned,
  earnedDate: badge.earnedDate,
  iconicTaxonName: badge.iconicTaxonName,
  iconicTaxonId: badge.iconicTaxonId,
  count: badge.count,
  earnedIconName: badge.earnedIconName,
  infoText: badge.infoText,
  index: badge.index,
} );

type BadgePOJO = ReturnType<typeof badgeToPOJO>;

export default BadgeRealm;
export type { BadgePOJO };
export { badgeToPOJO };

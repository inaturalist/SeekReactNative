import type { ObjectSchema } from "realm";
import Realm from "realm";

import type PhotoRealm from "./PhotoRealm";
import { photoToPOJO } from "./PhotoRealm";

class TaxonRealm extends Realm.Object<TaxonRealm> {
  name!: string;
  id!: number;
  preferredCommonName!: string | null;
  defaultPhoto!: PhotoRealm | null;
  iconicTaxonId!: number;
  ancestorIds!: Realm.List<number>;

  static schema: ObjectSchema = {
    name: "TaxonRealm",
    primaryKey: "id",
    properties: {
      name: { type: "string", default: "" },
      id: { type: "int", default: 0 },
      preferredCommonName: "string?", // remove this
      defaultPhoto: "PhotoRealm?", // this should be a PhotoRealm object, but that type is causing errors
      iconicTaxonId: { type: "int", default: 0 },
      ancestorIds: "int[]",
    },
  };
}

const taxonToPOJO = ( taxon: TaxonRealm ) => ( {
  name: taxon.name,
  id: taxon.id,
  preferredCommonName: taxon.preferredCommonName,
  defaultPhoto: taxon.defaultPhoto && photoToPOJO( taxon.defaultPhoto ),
  iconicTaxonId: taxon.iconicTaxonId,
  ancestorIds: Array.from( taxon.ancestorIds ),
} );

type TaxonPOJO = ReturnType<typeof taxonToPOJO>;

export default TaxonRealm;
export type { TaxonPOJO };
export { taxonToPOJO };

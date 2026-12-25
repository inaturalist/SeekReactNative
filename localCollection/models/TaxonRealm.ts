import type { ObjectSchema } from "realm";
import Realm from "realm";

import { loadedOr } from "../../utility/asyncResult";
import { parseTaxonId } from "../../utility/taxonId";
import type PhotoRealm from "./PhotoRealm";
import { photoToPOJO } from "./PhotoRealm";

class TaxonRealm extends Realm.Object<TaxonRealm> {
  declare name: string;
  declare id: number;
  declare preferredCommonName: string | null;
  declare defaultPhoto: PhotoRealm | null;
  declare iconicTaxonId: number;
  declare ancestorIds: Realm.List<number>;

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

// null for a taxon with an invalid id
const taxonToPOJO = ( taxon: TaxonRealm ) => {
  const id = loadedOr( parseTaxonId( taxon.id, "the local collection" ), null );
  return id === null ? null : {
    name: taxon.name,
    id,
    preferredCommonName: taxon.preferredCommonName,
    defaultPhoto: taxon.defaultPhoto && photoToPOJO( taxon.defaultPhoto ),
    iconicTaxonId: taxon.iconicTaxonId,
    ancestorIds: Array.from( taxon.ancestorIds ),
  };
};

type TaxonPOJO = NonNullable<ReturnType<typeof taxonToPOJO>>;

export default TaxonRealm;
export type { TaxonPOJO };
export { taxonToPOJO };

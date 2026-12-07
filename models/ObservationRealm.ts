import type { ObjectSchema } from "realm";
import Realm from "realm";

import type TaxonRealm from "./TaxonRealm";

class ObservationRealm extends Realm.Object<ObservationRealm> {
  uuidString!: string | null;
  date!: Date | null;
  taxon!: TaxonRealm | null;
  latitude!: number | null;
  longitude!: number | null;

  static schema: ObjectSchema = {
    name: "ObservationRealm",
    primaryKey: "uuidString",
    properties: {
      uuidString: "string?",
      date: "date?",
      taxon: "TaxonRealm?",
      latitude: { type: "float", optional: true, default: 0.0 },
      longitude: { type: "float", optional: true, default: 0.0 },
    },
  };
}

export default ObservationRealm;

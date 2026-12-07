import type { ObjectSchema } from "realm";
import Realm from "realm";

import type TaxonRealm from "./TaxonRealm";
import { taxonToPOJO } from "./TaxonRealm";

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

const observationToPOJO = ( observation: ObservationRealm ) => ( {
  uuidString: observation.uuidString,
  date: observation.date,
  taxon: observation.taxon && taxonToPOJO( observation.taxon ),
  latitude: observation.latitude,
  longitude: observation.longitude,
} );

type ObservationPOJO = ReturnType<typeof observationToPOJO>;

export default ObservationRealm;
export type { ObservationPOJO };
export { observationToPOJO };

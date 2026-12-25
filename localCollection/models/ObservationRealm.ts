import type { ObjectSchema } from "realm";
import Realm from "realm";

import { parseRecordedCoordinates } from "../../utility/coordinates";
import type TaxonRealm from "./TaxonRealm";
import { taxonToPOJO } from "./TaxonRealm";

class ObservationRealm extends Realm.Object<ObservationRealm> {
  declare uuidString: string | null;
  declare date: Date | null;
  declare taxon: TaxonRealm | null;
  declare latitude: number | null;
  declare longitude: number | null;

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
  ...parseRecordedCoordinates( observation.latitude, observation.longitude, "the local collection" ),
} );

type ObservationPOJO = ReturnType<typeof observationToPOJO>;

export default ObservationRealm;
export type { ObservationPOJO };
export { observationToPOJO };

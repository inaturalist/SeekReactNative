import type { ObjectSchema } from "realm";
import Realm from "realm";

class ChallengeRealm extends Realm.Object<ChallengeRealm> {
  name!: string;
  description!: string;
  totalSpecies!: number;
  backgroundName!: string | null;
  earnedIconName!: string | null;
  missions!: Realm.List<string>;
  numbersObserved!: Realm.List<number>;
  percentComplete!: number;
  availableDate!: Date | null;
  startedDate!: Date | null;
  completedDate!: Date | null;
  photographer!: string | null;
  action!: string;
  logo!: string;
  sponsorName!: string;
  secondLogo!: string;
  badgeName!: string;
  index!: number;

  static schema: ObjectSchema = {
    name: "ChallengeRealm",
    primaryKey: "name",
    properties: {
      name: { type: "string", default: "" },
      description: { type: "string", default: "" },
      totalSpecies: { type: "int", default: 0 },
      backgroundName: "string?",
      earnedIconName: "string?",
      missions: "string[]",
      numbersObserved: "int[]",
      percentComplete: { type: "int", default: 0 },
      availableDate: "date?",
      startedDate: "date?",
      completedDate: "date?",
      photographer: "string?",
      action: { type: "string" },
      logo: { type: "string" },
      sponsorName: { type: "string" },
      // this is the dark version of the logo
      secondLogo: { type: "string" },
      badgeName: { type: "string" },
      index: { type: "int", default: 0 },
    },
  };
}

const challengeToPOJO = ( challenge: ChallengeRealm ) => ( {
  name: challenge.name,
  description: challenge.description,
  totalSpecies: challenge.totalSpecies,
  backgroundName: challenge.backgroundName,
  earnedIconName: challenge.earnedIconName,
  missions: Array.from( challenge.missions ),
  numbersObserved: Array.from( challenge.numbersObserved ),
  percentComplete: challenge.percentComplete,
  availableDate: challenge.availableDate,
  startedDate: challenge.startedDate,
  completedDate: challenge.completedDate,
  photographer: challenge.photographer,
  action: challenge.action,
  logo: challenge.logo,
  sponsorName: challenge.sponsorName,
  secondLogo: challenge.secondLogo,
  badgeName: challenge.badgeName,
  index: challenge.index,
} );

type ChallengePOJO = ReturnType<typeof challengeToPOJO>;

export default ChallengeRealm;
export type { ChallengePOJO };
export { challengeToPOJO };

import type { BadgePOJO, ChallengePOJO, ObservationPOJO, TaxonPOJO } from "../localCollection/types";
import { calculatePercent, setChallengeDetails } from "../utility/challengeHelpers";
import type { MaybeCoordinates } from "../utility/coordinates";
import badgesDict from "../utility/dictionaries/badgesDict";
import challengesDict from "../utility/dictionaries/challengesDict";
import { taxonIds } from "../utility/dictionaries/taxonomyDicts";
import type { ObservationDate } from "../utility/observationDate";
import type { TaxonId } from "../utility/taxonId";

// above every real taxon id, so a made-up species never counts as the bird or plant taxon of a mission
let lastId = 100_000_000;
const nextId = () => {
  lastId += 1;
  return lastId;
};

const makeTaxonId = ( id: number ) => id as TaxonId;

const makeTaxon = ( overrides: Partial<Omit<TaxonPOJO, "id">> & { id?: number } = {} ): TaxonPOJO => {
  const id = makeTaxonId( overrides.id ?? nextId() );
  const iconicTaxonId = overrides.iconicTaxonId ?? taxonIds.plants ?? 0;
  return {
    name: `Species ${id}`,
    preferredCommonName: `Common Name ${id}`,
    defaultPhoto: { mediumUrl: `file:///photo-${id}.jpg`, backupUri: null, lastUpdated: null },
    iconicTaxonId,
    ancestorIds: [iconicTaxonId, id],
    ...overrides,
    id,
  };
};

// as numbers in the database, which can hold anything: the app parses them when it reads them
const makeCoordinates = ( latitude: number | null, longitude: number | null ) => ( { latitude, longitude } as MaybeCoordinates );

type Unparsed<T> = Omit<T, "latitude" | "longitude" | "date"> & {
  latitude?: number | null;
  longitude?: number | null;
  date?: Date | null;
};

const makeObservation = (
  { latitude = 37.5, longitude = -122.5, date = new Date( "2024-06-01T12:00:00Z" ), ...overrides }:
    Partial<Unparsed<ObservationPOJO>> = {}
): ObservationPOJO => ( {
  uuidString: `observation-${nextId()}`,
  date: date as ObservationDate | null,
  taxon: makeTaxon(),
  ...makeCoordinates( latitude, longitude ),
  ...overrides,
} );

// One of the app's challenges, by its index in challengesDict. Give the species observed per mission for one the user
// started, at most the number the mission asks for; its progress and completion follow from them.
const makeChallenge = (
  { index = 0, numbersObserved }: { index?: number; numbersObserved?: number[] } = {}
): ChallengePOJO => {
  const { photographer = null, badgeName = "seek_challenges.badge", ...challenge } = Object.values( challengesDict )[index];
  const observed = ( numbersObserved ?? [] ).reduce( ( sum, number ) => sum + number, 0 );
  const percentComplete = calculatePercent( observed, challenge.totalSpecies );
  return {
    ...challenge,
    ...setChallengeDetails( challenge.availableDate ),
    photographer,
    badgeName,
    index,
    numbersObserved: numbersObserved ?? [],
    percentComplete,
    startedDate: numbersObserved ? new Date( "2024-05-01T12:00:00Z" ) : null,
    completedDate: percentComplete === 100 ? new Date( "2024-06-01T12:00:00Z" ) : null,
  };
};

// One of the app's badges or levels, by its key in badgesDict; earned when it has an earnedDate, or from the start like
// the tadpole level
const makeBadge = (
  { key = "cub", earnedDate = null }: { key?: string; earnedDate?: Date | null } = {}
): BadgePOJO => ( {
  iconicTaxonName: null,
  iconicTaxonId: 0,
  ...badgesDict[key],
  earned: earnedDate !== null || badgesDict[key].earned === true,
  earnedDate,
} );

export type { Unparsed };
export { makeBadge, makeChallenge, makeCoordinates, makeObservation, makeTaxon, makeTaxonId };

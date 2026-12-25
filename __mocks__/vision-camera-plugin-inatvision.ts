import type * as InatVision from "vision-camera-plugin-inatvision";

export const getPredictionsForImage = jest.fn( () => Promise.resolve( {
  predictions: [],
  commonAncestor: undefined,
} ) );
// The mocked camera sends a frame on every update. A species makes the app ignore the next frames for a while;
// any other answer would update the camera again, forever.
export const inatVision = jest.fn( () => ( {
  timestamp: 0,
  predictions: [{
    name: "Sempervivum tectorum",
    rank_level: 10,
    rank: "species",
    combined_score: 96.8,
    taxon_id: 51779,
    ancestor_ids: [47126, 51779],
  }],
} ) );
export const getPredictionsForLocation = jest.fn( () => Promise.resolve( { predictions: [] } ) );
export const removeLogListener = jest.fn( );
export const resetStoredResults = jest.fn( );
export const getCellLocation = jest.fn( ( location: Parameters<typeof InatVision.getCellLocation>[0] ) => ( {
  ...location,
  elevation: 12,
} ) );

export const MODE = {
  BEST_BRANCH: "BEST_BRANCH",
  COMMON_ANCESTOR: "COMMON_ANCESTOR",
};

export const COMMON_ANCESTOR_RANK_TYPE = {
  MAJOR: "major",
  UNRESTRICTED: "unrestricted",
};

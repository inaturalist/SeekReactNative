// This wraps our vision camera plugin,
// so we can mock it for e2e tests in simulators without camera.
import * as InatVision from "vision-camera-plugin-inatvision";

const mockModelResult = {
  timestamp: Date.now(),
  predictions: [
    {
      name: "Sempervivum tectorum",
      rank_level: 10,
      rank: "species",
      combined_score: 96.8,
      taxon_id: 51779,
      ancestor_ids: [47126, 211194, 47125, 47124, 71289, 51890, 62379],
    },
  ],
};

const mockVision = ( ) => {
  "worklet";

  return mockModelResult;
};

/*
  We are mocking the frame processor plugin to return a defined mocked prediction.
  A photo from the camera carries this prediction to the match screen. The example cv
  model only runs on photos from the gallery, through getPredictionsForImage, which is
  not mocked.
*/
export default {
  ...InatVision,
  inatVision: mockVision,
};

import inatjs from "inaturalistjs";

import type { ApiObservationPhotosCreateParams, ApiOpts } from "./types";

const createObservationPhoto = (
  params: ApiObservationPhotosCreateParams,
  opts: ApiOpts,
): Promise<unknown> => inatjs.observation_photos.create( params, opts );

export { createObservationPhoto };

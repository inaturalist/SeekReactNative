import inatjs, { FileUpload } from "inaturalistjs";

import type { ApiObservationPhotosCreateParams, ApiOpts } from "./types";

// Uploads the JPEG at uri
const createObservationPhoto = (
  params: ApiObservationPhotosCreateParams,
  uri: string,
  opts: ApiOpts,
): Promise<unknown> => inatjs.observation_photos.create( {
  ...params,
  file: new FileUpload( {
    uri,
    name: "photo.jpeg",
    type: "image/jpeg",
  } ),
}, opts );

export { createObservationPhoto };

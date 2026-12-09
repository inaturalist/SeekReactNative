import inatjs from "inaturalistjs";

import type { ApiOpts, ApiResponse, ApiUser } from "./types";

const fetchUserMe = ( opts: ApiOpts ): Promise<ApiResponse<ApiUser>> => inatjs.users.me( opts );

export { fetchUserMe };

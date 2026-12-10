import inatjs from "inaturalistjs";

import type {
  ApiAnnouncement,
  ApiAnnouncementsSearchParams,
  ApiOpts,
  ApiResponse,
} from "./types";

const searchAnnouncements = (
  params: ApiAnnouncementsSearchParams,
  opts: ApiOpts,
): Promise<ApiResponse<ApiAnnouncement>> => inatjs.announcements.search( params, opts );

const dismissAnnouncement = ( params: { id: number }, opts: ApiOpts ): Promise<unknown> => (
  inatjs.announcements.dismiss( params, opts )
);

export { dismissAnnouncement, searchAnnouncements };

import inatjs from "inaturalistjs";

import type {
  ApiAnnouncement,
  ApiAnnouncementsSearchParams,
  ApiOpts,
} from "./types";

// resolves with a list, not a paginated response
const searchAnnouncements = (
  params: ApiAnnouncementsSearchParams,
  opts: ApiOpts,
): Promise<ApiAnnouncement[]> => inatjs.announcements.search( params, opts );

const dismissAnnouncement = ( params: { id: number }, opts: ApiOpts ): Promise<unknown> => (
  inatjs.announcements.dismiss( params, opts )
);

export { dismissAnnouncement, searchAnnouncements };

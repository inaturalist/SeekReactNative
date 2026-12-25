import type * as Announcements from "../../api/announcements";
import type * as Auth from "../../api/auth";
import type * as Identifications from "../../api/identifications";
import type * as Jwt from "../../api/jwt";
import type * as Log from "../../api/log";
import type * as ObservationPhotos from "../../api/observationPhotos";
import type * as Observations from "../../api/observations";
import type * as Taxa from "../../api/taxa";
import type { ApiResponse } from "../../api/types";
import type * as Users from "../../api/users";

// The one place integration tests fake the network: every api/ module, as a server with nothing on it.
// A test that needs an answer spies on the module, and jest restores it afterwards:
// jest.spyOn( taxaApi, "fetchTaxon" ).mockResolvedValue( … )

const nothing = <T>(): Promise<ApiResponse<T>> => Promise.resolve( { page: 1, per_page: 0, results: [], total_results: 0 } );

// A write would only seem to succeed, so the test has to say what the server answers
const unanswered = ( name: string ) => (): Promise<never> => Promise.reject( new Error( `${name} is not faked in this test` ) );

const announcements: typeof Announcements = {
  dismissAnnouncement: unanswered( "dismissAnnouncement" ),
  searchAnnouncements: () => Promise.resolve( [] ),
};

const auth: typeof Auth = {
  createUser: unanswered( "createUser" ),
  fetchOAuthToken: unanswered( "fetchOAuthToken" ),
  requestParentalConsent: unanswered( "requestParentalConsent" ),
  requestPasswordReset: unanswered( "requestPasswordReset" ),
};

const identifications: typeof Identifications = { fetchSimilarSpecies: nothing };

const jwt: typeof Jwt = {
  createJwtToken: () => "fake-jwt",
  fetchJSONWebToken: () => Promise.resolve( { status: "loaded", data: "fake-jwt" } ),
};

const log: typeof Log = {
  LogLevels: jest.requireActual<typeof Log>( "../../api/log" ).LogLevels,
  logToApi: () => Promise.resolve( { status: "failed", error: { type: "unknown" } } ),
};

const observationPhotos: typeof ObservationPhotos = { createObservationPhoto: unanswered( "createObservationPhoto" ) };

const observations: typeof Observations = {
  createObservation: unanswered( "createObservation" ),
  fetchObservationsHistogram: () => Promise.resolve( { results: { month_of_year: {} } } ),
  fetchSpeciesCounts: nothing,
  searchObservations: nothing,
};

const taxa: typeof Taxa = {
  autocompleteTaxa: nothing,
  fetchSpeciesNearby: () => Promise.resolve( { status: "loaded", data: [] } ),
  fetchTaxon: nothing,
};

const users: typeof Users = { fetchUserMe: unanswered( "fetchUserMe" ) };

export { announcements, auth, identifications, jwt, log, observationPhotos, observations, taxa, users };

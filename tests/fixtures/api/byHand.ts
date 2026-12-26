// Answers that need a login or write to the server, so they are not recorded but written after the server's code:
// https://github.com/inaturalist/inaturalist/tree/main/app/controllers and, for users/me and log,
// https://github.com/inaturalist/iNaturalistAPI/tree/main/lib/controllers
const SITE = "https://www.inaturalist.org";
const API = "https://api.inaturalist.org";

const uuid = "00000000-0000-0000-0000-000000000001";

// inaturalistjs sends the token as it is
const sent = { authorization: "not-a-real-token" };

const announcements = {
  request: `GET ${SITE}/announcements/active?placement=mobile&locale=en`,
  sent,
  status: 200,
  body: [{
    id: 1,
    body: "<p>Hello</p>",
    clients: ["seek"],
    dismissible: true,
    end: "2024-07-01T00:00:00.000Z",
    locales: ["en"],
    parent_announcement_id: null,
    placement: "mobile/home",
    start: "2024-06-01T00:00:00.000Z",
  }],
};

const dismissedAnnouncement = { request: `PUT ${SITE}/announcements/1/dismiss`, sent, status: 204 };

const apiToken = { request: `GET ${SITE}/users/api_token`, sent: { authorization: "Bearer not-a-real-token" }, status: 200, body: { api_token: "not-a-real-token" } };
const apiTokenSignedOut = { request: `GET ${SITE}/users/api_token`, status: 401 };
const apiTokenMaintenance = { request: `GET ${SITE}/users/api_token`, status: 503, body: "<html>Down for maintenance</html>" };

const oauthToken = {
  request: `POST ${SITE}/oauth/token`,
  sent: { json: { grant_type: "password", username: "someone", password: "password" } },
  status: 200,
  body: { access_token: "not-a-real-token", token_type: "Bearer", scope: "login write", created_at: 1717243200 },
};
const oauthTokenWrongPassword = {
  request: `POST ${SITE}/oauth/token`,
  status: 400,
  body: { error: "invalid_grant", error_description: "Invalid email, username, or password." },
};

const createdUser = {
  request: `POST ${SITE}/users.json`,
  sent: { json: { user: { login: "someone" } } },
  status: 200,
  body: { id: 1, login: "someone", name: null, observations_count: 0, identifications_count: 0 },
};
const createdUserToConfirm = {
  request: `POST ${SITE}/users.json`,
  status: 201,
  body: { message: "Please confirm your email address." },
};
const refusedUser = {
  request: `POST ${SITE}/users.json`,
  status: 422,
  body: { errors: ["Username has already been taken"] },
};

// redirects to the login page
const passwordReset = { request: `POST ${SITE}/users/password`, sent: { json: { user: { email: "someone@example.com" } } }, status: 200, body: "<html></html>" };
const parentalConsent = { request: `POST ${SITE}/users/parental_consent`, sent: { json: { email: "someone@example.com" } }, status: 204 };

const createdObservation = {
  request: `POST ${SITE}/observations`,
  sent: { ...sent, json: { observation: { uuid, taxon_id: 48484 } } },
  status: 200,
  body: [{ id: 1, uuid, taxon_id: 48484, user_login: "someone", iconic_taxon_name: "Insecta", project_observations: [] }],
};
const createdObservationPhoto = {
  request: `POST ${SITE}/observation_photos`,
  sent,
  status: 200,
  body: { id: 1, uuid, observation_id: 1, photo_id: 1, photo: { id: 1 } },
};

const userMe = {
  request: `GET ${API}/v1/users/me`,
  sent,
  status: 200,
  body: {
    total_results: 1,
    page: 1,
    per_page: 1,
    results: [{ id: 1, login: "someone", icon_url: null, roles: [] }],
  },
};

const log = { request: `POST ${API}/v2/log`, status: 200, body: "" };

export {
  announcements,
  apiToken,
  apiTokenMaintenance,
  apiTokenSignedOut,
  createdObservation,
  createdObservationPhoto,
  createdUser,
  createdUserToConfirm,
  dismissedAnnouncement,
  log,
  oauthToken,
  oauthTokenWrongPassword,
  parentalConsent,
  passwordReset,
  refusedUser,
  userMe,
};

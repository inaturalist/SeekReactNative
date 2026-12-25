// The e2e build talks to the server in e2e/fakeServer.ts, never to iNaturalist, and holds no secrets.
const site = "http://localhost:8123";

const EnvConfig = {
  apiURL: `${site}/v1`,
  writeApiURL: site,
  apiHost: site,
  oauthApiURL: site,
  jwtSecret: "e2e",
  appId: "e2e",
  appSecret: "e2e",
};

export default EnvConfig;

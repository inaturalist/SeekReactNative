import * as usersApi from "../../api/users";
import { saveAccessToken } from "../../utility/deviceSettings";

// The app starts signed in when this runs before renderApp
const signIn = async () => {
  await saveAccessToken( "token" );
  jest.spyOn( usersApi, "fetchUserMe" ).mockResolvedValue( {
    page: 1,
    per_page: 1,
    results: [{ icon_url: null, id: 1, login: "seeker", roles: [] }],
    total_results: 1,
  } );
};

export { signIn };

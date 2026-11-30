import * as React from "react";

export interface UserProfile {
  // nullable because they are read back from optional LoginRealm fields
  login: string | null;
  icon: string | null;
  isAdmin: boolean;
}

interface UserContextValue {
  // the access token, null when logged out
  login: string | null;
  userProfile: UserProfile | null;
  updateLogin: ( ) => Promise<void>;
}

// Logged out until UserLoginProvider has read the saved login
const UserContext = React.createContext<UserContextValue>( {
  login: null,
  userProfile: null,
  updateLogin: async ( ) => {},
} );

export { UserContext };

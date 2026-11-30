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

const UserContext = React.createContext<UserContextValue | undefined>( undefined );

function useUser( ) {
  const context = React.useContext( UserContext );
  if ( context === undefined ) {
    throw new Error( "useUser must be used within a UserLoginProvider" );
  }
  return context;
}

export { UserContext, useUser };

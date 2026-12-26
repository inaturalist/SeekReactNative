import type { PropsWithChildren } from "react";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { setupChallenges } from "../../localCollection/challenges";
import { deleteLogin, saveLogin } from "../../localCollection/login";
import { loadedOr } from "../../utility/asyncResult";
import { showAdminAlert } from "../../utility/challengeHelpers";
import { fetchAccessToken } from "../../utility/deviceSettings";
import { fetchUserProfile } from "../../utility/loginHelpers";

interface UserProfile {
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

const UserContext = createContext<UserContextValue | undefined>( undefined );

const UserLoginProvider = ( { children }: PropsWithChildren ) => {
  const [login, setLogin] = useState<string | null>( null );
  const [userProfile, setUserProfile] = useState<UserProfile | null>( null );

  const getLoggedIn = useCallback( ( ) => fetchAccessToken( ).then( async ( token ) => {
    if ( !token ) {
      void setupChallenges( false );
      await deleteLogin( ).catch( ( e ) => console.log( e, "can't delete saved login" ) );
      setLogin( null );
      setUserProfile( null );
    } else {
      // no profile without internet
      const profile = loadedOr( await fetchUserProfile( token ), null );
      // the user signed out, or in again, while the profile was loading
      if ( await fetchAccessToken( ) !== token ) { return; }
      const savedLogin = await saveLogin( profile, token ).catch( ( e ) => {
        console.log( e, "can't fetch saved login" );
        return null;
      } );
      // offline with nothing stored: stay logged out until the next update
      if ( !savedLogin ) { return; }

      const profileObj = {
        login: savedLogin.username,
        // icon_url is higher resolution than icon
        icon: savedLogin.profilePhoto,
        isAdmin: savedLogin.isAdmin,
      };
      setUserProfile( profileObj );
      void setupChallenges( savedLogin.isAdmin ).then( ( upcomingAdded ) => {
        // lets admins know to expect the newest challenge before the start of the month
        if ( upcomingAdded ) { showAdminAlert( ); }
      } );
      setLogin( savedLogin.loginToken );
    }
  } ), [] );

  useEffect( ( ) => {
    void getLoggedIn( );
  }, [getLoggedIn] );

  const updateLogin = ( ) => getLoggedIn( );

  const userContextValue = {
    login,
    updateLogin,
    userProfile,
  };

  return (
    <UserContext.Provider value={userContextValue}>
      {children}
    </UserContext.Provider>
  );
};

function useUser( ) {
  const context = useContext( UserContext );
  if ( context === undefined ) {
    throw new Error( "useUser must be used within a UserLoginProvider" );
  }
  return context;
}

export {
  UserLoginProvider,
  useUser,
};

import type { PropsWithChildren } from "react";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Realm from "realm";

import realmConfig from "../../models";
import LoginRealm from "../../models/LoginRealm";
import { setupChallenges } from "../../utility/challengeHelpers";
import { fetchAccessToken, fetchUserProfile } from "../../utility/loginHelpers";

// the user record returned by the iNaturalist API
export interface INatProfile {
  login: string;
  icon_url: string | null;
  roles?: string[];
}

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

  const checkINatAdminStatus = ( profile: INatProfile ) => {
    if ( profile.roles?.includes( "admin" ) ) {
      return true;
    }
    return false;
  };

  // profile is null when offline
  const updateSavedLogin = useCallback( async ( profile: INatProfile | null, token: string ) => {
    try {
      const realm = await Realm.open( realmConfig );
      const savedLogin = realm.objects( LoginRealm );

      if ( profile === null ) {
        return savedLogin;
      }

      if ( savedLogin.length === 0 || !savedLogin[0] ) {
        realm.write( ( ) => {
          realm.create( "LoginRealm", {
            loginToken: token,
            username: profile.login,
            profilePhoto: profile.icon_url,
            isAdmin: checkINatAdminStatus( profile ),
          } );
        } );
      } else if (
        savedLogin[0].username !== profile.login
        || savedLogin[0].profilePhoto !== profile.icon_url
        || savedLogin[0].loginToken !== token
        || savedLogin[0].isAdmin !== checkINatAdminStatus( profile )
      ) {
        realm.write( ( ) => {
          savedLogin[0].username = profile.login;
          savedLogin[0].profilePhoto = profile.icon_url;
          savedLogin[0].isAdmin = checkINatAdminStatus( profile );
          savedLogin[0].loginToken = token;
        } );
      }
      return savedLogin;
    } catch ( e ) {
      console.log( e, "can't fetch saved login" );
    }
  }, [] );

  const deleteSavedLogin = async ( ) => {
    try {
      const realm = await Realm.open( realmConfig );
      const savedLogin = realm.objects( "LoginRealm" );
      realm.write( ( ) => {
        realm.delete( savedLogin );
      } );
    } catch ( e ) {
      console.log( e, "can't delete saved login" );
    }
  };

  const getLoggedIn = useCallback( async ( ) => {
    const token = await fetchAccessToken( );

    if ( !token ) {
      setupChallenges( false );
      await deleteSavedLogin( );
      setLogin( null );
    } else {
      // profile is null when no internet
      const profile = await fetchUserProfile( token );
      const savedLogin = ( await updateSavedLogin( profile, token ) )!;

      const profileObj = {
        login: savedLogin[0].username,
        // icon_url is higher resolution than icon
        icon: savedLogin[0].profilePhoto,
        isAdmin: savedLogin[0].isAdmin,
      };
      setUserProfile( profileObj );
      setupChallenges( savedLogin[0].isAdmin );
      setLogin( savedLogin[0].loginToken );
    }
  }, [updateSavedLogin] );

  useEffect( ( ) => {
    getLoggedIn( );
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
  UserContext,
  UserLoginProvider,
  useUser,
};

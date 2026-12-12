import Realm from "realm";

import realmConfig from "../models";
import LoginRealm from "../models/LoginRealm";
import type { INatProfile } from "../types/domain";

interface SavedLogin {
  loginToken: string | null;
  username: string | null;
  profilePhoto: string | null;
  isAdmin: boolean;
}

// stores the token and profile, or with a null profile (offline) keeps what is stored; null when nothing is stored
const saveLogin = async ( profile: INatProfile | null, token: string ): Promise<SavedLogin | null> => {
  const realm = await Realm.open( realmConfig );
  const saved = realm.objects( LoginRealm )[0];

  if ( profile === null ) {
    if ( !saved ) { return null; }
    const { loginToken, username, profilePhoto, isAdmin } = saved;
    return { loginToken, username, profilePhoto, isAdmin };
  }

  const login: SavedLogin = {
    loginToken: token,
    username: profile.login,
    profilePhoto: profile.icon_url,
    isAdmin: !!profile.roles?.includes( "admin" ),
  };
  const changed = !saved || ( Object.keys( login ) as ( keyof SavedLogin )[] ).some( ( key ) => saved[key] !== login[key] );
  if ( changed ) {
    realm.write( ( ) => {
      if ( saved ) {
        Object.assign( saved, login );
      } else {
        realm.create( LoginRealm, login );
      }
    } );
  }
  return login;
};

const deleteLogin = async ( ): Promise<void> => {
  const realm = await Realm.open( realmConfig );
  realm.write( ( ) => {
    realm.delete( realm.objects( LoginRealm ) );
  } );
};

// stores the user's count of observations uploaded from Seek and returns it; throws when no login is stored
const saveObservationCount = async ( count: number ): Promise<number> => {
  const realm = await Realm.open( realmConfig );
  const saved = realm.objects( LoginRealm );

  if ( saved[0].observationCount !== count ) {
    realm.write( () => {
      saved[0].observationCount = count;
    } );
  }
  return saved[0].observationCount;
};

export type { SavedLogin };
export {
  deleteLogin,
  saveLogin,
  saveObservationCount,
};

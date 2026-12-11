import React, { useState } from "react";
import { View } from "react-native";
import * as RNLocalize from "react-native-localize";

import i18n from "../../../i18n";
import styles from "../../../styles/auth/signup";
import { saveAccessToken } from "../../../utility/deviceSettings";
import EnvConfig from "../../../utility/envConfig";
import { createJwtToken } from "../../../utility/helpers";
import { formatError } from "../../../utility/loginHelpers";
import createUserAgent from "../../../utility/userAgent";
import type { RootStackScreenProps, SignupUser } from "../../Navigation/types";
import { useUser } from "../../Providers/UserLoginProvider";
import GreenButton from "../../UIComponents/Buttons/GreenButton";
import GreenText from "../../UIComponents/GreenText";
import InputField from "../../UIComponents/InputField";
import ScrollWithHeader from "../../UIComponents/Screens/ScrollWithHeader";
import ErrorMessage from "../ErrorMessage";

// login and password are only set once the user types them on this screen
interface User extends SignupUser {
  login?: string;
  password?: string;
  password_confirmation?: string;
}

type Props = RootStackScreenProps<"Signup">;

const site = EnvConfig.oauthApiURL;

const SignUpScreen = ( { route, navigation }: Props ) => {
  const { updateLogin } = useUser( );
  const [user, setUser] = useState<User>( { ...route.params.user } );
  const [error, setError] = useState<string | null>( null );

  const resetForm = ( ) => setUser( current => ( {
    ...current,
    login: "",
    password: "",
    password_confirmation: "",
  } ) );

  const retrieveOAuthToken = ( ) => {
    const params = {
      client_id: EnvConfig.appId,
      client_secret: EnvConfig.appSecret,
      grant_type: "password",
      username: user.login,
      password: user.password,
      locale: i18n.locale,
    };

    const headers = {
      "Content-Type": "application/json",
      "User-Agent": createUserAgent( ),
    };

    fetch( `${site}/oauth/token`, {
      method: "POST",
      body: JSON.stringify( params ),
      headers,
    } )
      .then( response => response.json( ) )
      .then( ( responseJson: {
        error_description?: string;
        error?: number;
        access_token: string;
      } ) => {
        const errorDescription = responseJson.error_description;
        if ( errorDescription ) {
          setError( errorDescription );
        } else if ( responseJson.error === 400 ) {
          setError( i18n.t( "inat_login.authentication_failed" ) );
        }

        const accessToken = responseJson.access_token;
        saveAccessToken( accessToken );
        updateLogin( );
        resetForm( );
        navigation.navigate( "LoginSuccess" );
      } ).catch( ( e ) => {
        console.log( e, "couldn't get /oauth/token" );
        setError( null );
      } );
  };

  const createNewiNatUser = ( ) => {
    const token = createJwtToken( );
    const params = {
      user: {
        ...user,
        locale: i18n.locale,
        time_zone: RNLocalize.getTimeZone( ),
      },
    };

    const headers = {
      "Content-Type": "application/json",
      "User-Agent": createUserAgent( ),
      "Authorization": token,
    };

    fetch( `${site}/users.json`, {
      method: "POST",
      body: JSON.stringify( params ),
      headers,
    } )
      .then( response => response.json( ) )
      .then( ( responseJson: {
        errors: string[];
        id?: number;
        message: string;
        status: number;
      } ) => {
        const { errors, id, message } = responseJson;

        if ( responseJson.status === 201 ) {
          // message for the user to check their email confirmation
          setError( message );
        } else if ( errors?.length > 0 ) {
          setError( errors[0] );
        } else if ( id ) {
          retrieveOAuthToken( );
        }
      } ).catch( ( err ) => {
        setError( err );
      } );
  };

  const updateUsername = ( value: string ) => setUser( { ...user, login: value } );

  const updatePassword = ( value: string ) => setUser( {
    ...user,
    password: value,
    // note: we don't have a UI for password confirmation
    password_confirmation: value,
  } );

  return (
    <ScrollWithHeader header="login.sign_up">
      <View style={styles.leftTextMargins}>
        <GreenText allowFontScaling={false} smaller text="inat_login.username" />
      </View>
      <InputField
        handleTextChange={updateUsername}
        placeholder={i18n.t( "inat_login.username" )}
        text={user.login}
        type="username"
      />
      <View style={styles.leftTextMargins}>
        <GreenText allowFontScaling={false} smaller text="inat_login.password" />
      </View>
      <InputField
        handleTextChange={updatePassword}
        placeholder="*********"
        text={user.password}
        type="password"
      />
      {error
        ? <ErrorMessage error={formatError( error )} />
        : <View style={styles.greenButtonMargin} />}
      <GreenButton
        handlePress={createNewiNatUser}
        login
        text="inat_signup.sign_up"
      />
    </ScrollWithHeader>
  );
};

export default SignUpScreen;

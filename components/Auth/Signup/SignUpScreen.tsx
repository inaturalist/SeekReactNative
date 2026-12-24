import React, { useState } from "react";
import { View } from "react-native";
import * as RNLocalize from "react-native-localize";

import { createUser, fetchOAuthToken } from "../../../api/auth";
import i18n from "../../../i18n";
import styles from "../../../styles/auth/signup";
import { saveAccessToken } from "../../../utility/deviceSettings";
import { formatError } from "../../../utility/loginHelpers";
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
    fetchOAuthToken( user.login, user.password )
      .then( ( responseJson ) => {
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
    createUser( {
      ...user,
      locale: i18n.locale,
      time_zone: RNLocalize.getTimeZone( ),
    } )
      .then( ( responseJson ) => {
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

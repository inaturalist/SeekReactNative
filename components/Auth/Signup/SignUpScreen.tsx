import React, { Component } from "react";
import { View } from "react-native";
import * as RNLocalize from "react-native-localize";

import i18n from "../../../i18n";
import styles from "../../../styles/auth/signup";
import EnvConfig from "../../../utility/envConfig";
import { createJwtToken } from "../../../utility/helpers";
import { formatError, saveAccessToken } from "../../../utility/loginHelpers";
import createUserAgent from "../../../utility/userAgent";
import type { RootStackScreenProps, SignupUser } from "../../Navigation/types";
import GreenButton from "../../UIComponents/Buttons/GreenButton";
import GreenText from "../../UIComponents/GreenText";
import InputField from "../../UIComponents/InputField";
import ScrollWithHeader from "../../UIComponents/Screens/ScrollWithHeader";
import { UserContext } from "../../UserContext";
import ErrorMessage from "../ErrorMessage";

// login and password are only set once the user types them on this screen
interface User extends SignupUser {
  login?: string;
  password?: string;
  password_confirmation?: string;
}

interface State {
  user: User;
  error: string | null;
}

type Props = RootStackScreenProps<"Signup">;

const site = EnvConfig.oauthApiURL;

class SignUpScreen extends Component<Props, State> {
  constructor( props: Props ) {
    super( props );

    const { user } = props.route.params;

    this.state = {
      user: { ...user },
      error: null,
    };
  }

  setErrorOrMessage( error: string | null ): void {
    this.setState( { error } );
  }

  resetForm( ): void {
    const { user } = this.state;
    this.setState( {
      user: {
        ...user,
        login: "",
        password: "",
        password_confirmation: "",
      },
    } );
  }

  submitSuccess( ): void {
    const { navigation } = this.props;
    navigation.navigate( "LoginSuccess" );
  }

  retrieveOAuthToken( newUser: { updateLogin: () => void } ): void {
    const { user } = this.state;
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
          this.setErrorOrMessage( errorDescription );
        } else if ( responseJson.error === 400 ) {
          this.setErrorOrMessage( i18n.t( "inat_login.authentication_failed" ) );
        }

        const accessToken = responseJson.access_token;
        saveAccessToken( accessToken );
        newUser.updateLogin( );
        this.resetForm( );
        this.submitSuccess( );
      } ).catch( ( e ) => {
        console.log( e, "couldn't get /oauth/token" );
        this.setErrorOrMessage( null );
      } );
  }

  createNewiNatUser( newUser: { updateLogin: () => void } ): void {
    const { user } = this.state;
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
          this.setErrorOrMessage( message );
        } else if ( errors?.length > 0 ) {
          this.setErrorOrMessage( errors[0] );
        } else if ( id ) {
          this.retrieveOAuthToken( newUser );
        }
      } ).catch( ( err ) => {
        this.setErrorOrMessage( err );
      } );
  }

  submit( newUser?: { updateLogin: () => void } ): void {
    if ( newUser === undefined ) {
      throw new Error( "SignUpScreen must be used within a UserLoginProvider" );
    }
    this.createNewiNatUser( newUser );
  }

  updateUsername( value: string ): void {
    const { user } = this.state;

    this.setState( {
      user: {
        ...user,
        login: value,
      },
    } );
  }

  updatePassword( value: string ): void {
    const { user } = this.state;

    this.setState( {
      user: {
        ...user,
        password: value,
        // note: we don't have a UI for password confirmation
        password_confirmation: value,
      },
    } );
  }

  render( ) {
    const { error, user } = this.state;

    return (
      <UserContext.Consumer>
        {userContext => (
          <ScrollWithHeader header="login.sign_up">
            <View style={styles.leftTextMargins}>
              <GreenText allowFontScaling={false} smaller text="inat_login.username" />
            </View>
            <InputField
              handleTextChange={( value: string ) => this.updateUsername( value )}
              placeholder={i18n.t( "inat_login.username" )}
              text={user.login}
              type="username"
            />
            <View style={styles.leftTextMargins}>
              <GreenText allowFontScaling={false} smaller text="inat_login.password" />
            </View>
            <InputField
              handleTextChange={( value: string ) => this.updatePassword( value )}
              placeholder="*********"
              text={user.password}
              type="password"
            />
            {error
              ? <ErrorMessage error={formatError( error )} />
              : <View style={styles.greenButtonMargin} />}
            <GreenButton
              handlePress={( ) => this.submit( userContext )}
              login
              text="inat_signup.sign_up"
            />
          </ScrollWithHeader>
        ) }
      </UserContext.Consumer>
    );
  }
}

export default SignUpScreen;

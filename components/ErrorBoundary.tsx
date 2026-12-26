import React from "react";
import { ScrollView } from "react-native";
import RNRestart from "react-native-restart";
import { SafeAreaView } from "react-native-safe-area-context";

import { LogLevels, logToApi } from "../api/log";
import i18n from "../i18n";
import { log } from "../react-native-logs.config";
import { textStyles, viewStyles } from "../styles/errorBoundary";
import { baseTextStyles } from "../styles/textStyles";
import GreenButton from "./UIComponents/Buttons/GreenButton";
import StyledText from "./UIComponents/StyledText";

const logger = log.extend( "ErrorBoundary" );

// The logger prints only the message of an Error object, so give it the stack, which starts with the message
const stackOf = ( error: unknown ) => ( error instanceof Error && error.stack ) || String( error );

// https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
interface State {
  error: Error | null;
  info: React.ErrorInfo | null;
}

class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  constructor( props: React.PropsWithChildren ) {
    super( props );
    this.state = { error: null, info: null };
  }

  static getDerivedStateFromError( error: Error ) {
    // Update state so the next render will show the fallback UI.
    return { error };
  }

  componentDidCatch( error: Error, info: React.ErrorInfo ) {
    this.setState( { info } );
    logger.error( stackOf( error ) );
    if ( error.cause ) { logger.error( `Caused by: ${stackOf( error.cause )}` ); }
    logger.error( `Component stack: ${info?.componentStack}` );
    void logToApi( {
      level: LogLevels.ERROR,
      context: "ErrorBoundary",
      message: error.message,
      errorType: error.constructor?.name,
      // componentStack is a little more informative than what's generally in stack
      backtrace: info?.componentStack || error.stack,
    } );
  }

  render() {
    if ( this.state.error ) {
      // TODO allow this to take a fallback component as a prop so individual
      // boundaries can customize their error states
      return (
        <SafeAreaView style={viewStyles.container} edges={["top"]}>
          <ScrollView contentContainerStyle={viewStyles.scrollView}>
            <StyledText style={baseTextStyles.emptyState}>
              {i18n.t( "error_boundary.something_went_wrong" )}
            </StyledText>
            <StyledText style={[baseTextStyles.body, textStyles.text, viewStyles.marginBottom]}>
              {i18n.t( "error_boundary.if_youre_seeing_this_error" )}
            </StyledText>
            <GreenButton
              text="error_boundary.restart"
              handlePress={() => RNRestart.restart()}
              />
            <StyledText style={[baseTextStyles.body, textStyles.text]}>
              {i18n.t( "error_boundary.error" )}
            </StyledText>
            <StyledText style={[baseTextStyles.body, textStyles.text]}>
              {this.state.error.toString()}
            </StyledText>
            <StyledText style={[baseTextStyles.body, textStyles.text]}>
              {this.state.info?.componentStack}
            </StyledText>
          </ScrollView>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

import { useEffect } from "react";

import { LogLevels, logToApi } from "../../../api/log";
import { earnedBadges } from "../../../localCollection/badges";
import { challenges } from "../../../localCollection/challenges";
import { observations } from "../../../localCollection/observations";
import type { MonthlyLog } from "../../../utility/deviceSettings";
import { getLastRunMonth, saveLastRunMonth } from "../../../utility/deviceSettings";

const executeInNewMonth = async ( callback: () => void, log: MonthlyLog ) => {
  try {
    const lastRun = await getLastRunMonth( log );
    const currentMonth = new Date().getMonth();

    if ( lastRun !== currentMonth ) {
      // Run the function as the month has changed
      callback();

      // Update the last run month
      await saveLastRunMonth( log, currentMonth );
    }
  } catch ( error ) {
    console.error( "Error checking or updating last run month:", error );
  }
};

// Custom hook to send the achievements and badge state to the API once per month
function useAppLog() {
  useEffect( ( ) => {
    // For every badge the user has earned, we log the index, and earned date
    const logBadgesAppState = async () => {
      const earned = await earnedBadges( );
      // earned badges sort first, so an iconic taxon's badge here is earned only when it is its highest earned one
      const speciesBadges = earned.speciesBadges
        .filter( ( badge ) => badge.earned )
        .map( ( { index, earnedDate } ) => ( { index, earnedDate } ) );
      const level = {
        earnedDate: earned.level?.earnedDate,
        index: earned.level?.index,
      };

      const achievementsLogState = {
        level,
        speciesBadges,
      };
      await logToApi( {
        level: LogLevels.INFO,
        message: JSON.stringify( achievementsLogState ),
        context: "RootStack achievementsState v1",
      } );
    };

    void executeInNewMonth( logBadgesAppState, "achievements" );
  }, [] );

  useEffect( ( ) => {
    // For every challenge that has been started, we log the name, started date, percent complete, and completed date
    const logChallengesAppState = async () => {
      // Challenges that have been started
      const started = ( await challenges( ) ).filter( ( challenge ) => challenge.startedDate !== null );
      const challengesLogState = started.map( challenge => ( {
        name: challenge.name,
        startedDate: challenge.startedDate,
        percentComplete: challenge.percentComplete,
        completedDate: challenge.completedDate,
      } ) );

      await logToApi( {
        level: LogLevels.INFO,
        message: JSON.stringify( challengesLogState ),
        context: "RootStack challengesState v1",
      } );
    };

    void executeInNewMonth( logChallengesAppState, "challenges" );
  }, [] );

  useEffect( ( ) => {
    // For every observation the user has, we log the date and the taxonID
    const logChallengesAppState = async () => {
      const observationsLogState = ( await observations( ) ).map( ( { date, taxon } ) => ( {
        date,
        taxonID: taxon?.id,
        iconicTaxonId: taxon?.iconicTaxonId,
      } ) );

      await logToApi( {
        level: LogLevels.INFO,
        message: JSON.stringify( observationsLogState ),
        context: "RootStack observationsState v1",
      } );
    };

    void executeInNewMonth( logChallengesAppState, "observations" );
  }, [] );
}

export default useAppLog;

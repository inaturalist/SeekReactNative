import * as StoreReview from "react-native-store-review";
import Realm from "realm";

import realmConfig from "../models/index";
import type ReviewRealm from "../models/ReviewRealm";
import { isWithinPastYear } from "./dateHelpers";

const updateReviews = ( realm: Realm, reviews: Realm.Results<ReviewRealm> ): void => {
  realm.write( ( ) => {
    if ( reviews.length === 0 ) {
      realm.create( "ReviewRealm", {
        date: new Date(),
        timesSeen: 1,
      } );
    } else {
      reviews[0].timesSeen += 1;
    }
  } );
  StoreReview.requestReview( );
};

// react-native-store-review 0.4 removed isAvailable, so this is always false and no review is requested
const isAvailable = "isAvailable" in StoreReview && !!StoreReview.isAvailable;

const showStoreReview = ( ): void => {
  Realm.open( realmConfig ).then( ( realm ) => {
    const reviews = realm.objects<ReviewRealm>( "ReviewRealm" );

    if ( reviews.length > 0 ) {
      const withinYear = isWithinPastYear( reviews[0].date );
      if ( withinYear && isAvailable ) {
        if ( reviews[0].timesSeen < 3 ) {
          updateReviews( realm, reviews );
        }
      } else if ( isAvailable ) {
        realm.write( () => {
          realm.delete( reviews );
        } );
        updateReviews( realm, reviews );
      }
    } else if ( isAvailable ) {
      updateReviews( realm, reviews );
    }
  } ).catch( ( ) => {
    console.log( "couldn't show review modal" );
  } );
};

export {
  showStoreReview,
};

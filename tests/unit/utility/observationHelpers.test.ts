// the fake database is not a Realm instance, so open() is swapped in outside the class type
const mockOpen = jest.fn<Promise<object>, [unknown]>();
jest.mock( "realm", () => Object.assign( jest.requireActual<object>( "realm" ), {
  open: ( config: unknown ) => mockOpen( config ),
} ) );
jest.mock( "../../../utility/badgeHelpers", () => ( {
  checkNumberOfBadgesEarned: jest.fn(),
  deleteBadges: jest.fn(),
} ) );
jest.mock( "../../../utility/challengeHelpers", () => ( {
  checkNumberOfChallengesCompleted: jest.fn(),
  recalculateChallenges: jest.fn(),
} ) );
jest.mock( "../../../utility/notificationHelpers", () => ( { createNotification: jest.fn() } ) );
jest.mock( "../../../utility/photoHelpers", () => ( {
  createBackupUri: jest.fn(),
  deleteFile: jest.fn(),
} ) );

import { removeFromCollection } from "../../../utility/observationHelpers";

describe( "removeFromCollection", () => {
  it( "deletes the observation, its taxon and its photo", async () => {
    const photo = { backupUri: null };
    const taxon = { defaultPhoto: photo };
    const observations = [{ taxon }];
    const realm = {
      write: ( callback: () => void ) => callback(),
      objects: () => ( { filtered: () => observations } ),
      delete: jest.fn(),
    };
    mockOpen.mockResolvedValueOnce( realm );

    removeFromCollection( 1 );
    await new Promise( setImmediate );

    expect( realm.delete ).toHaveBeenCalledWith( photo );
    expect( realm.delete ).toHaveBeenCalledWith( observations );
    expect( realm.delete ).toHaveBeenCalledWith( taxon );
  } );
} );

import { earnedBadges } from "../../localCollection/badges";
import { challenge, checkForChallengesCompleted, recalculateChallenges } from "../../localCollection/challenges";
import { observations } from "../../localCollection/observations";
import { makeBadge, makeChallenge, makeObservation } from "../factories";
import { seedLocalCollection } from "../helpers/localCollection";

// The local collection hands back what the factories built, so the data fits the real schema
describe( "factories", () => {
  it( "builds observations of distinct taxa", async () => {
    const built = [makeObservation(), makeObservation()];
    await seedLocalCollection( { observations: built } );

    const stored = await observations();
    expect( stored ).toHaveLength( 2 );
    expect( stored ).toEqual( expect.arrayContaining( built ) );
  } );

  it( "builds a challenge not started, in progress or completed", async () => {
    const notStarted = makeChallenge();
    const inProgress = makeChallenge( { index: 1, numbersObserved: [4, 1, 0, 0, 0] } );
    const completed = makeChallenge( { index: 2, numbersObserved: [6, 3, 2, 2] } );
    await seedLocalCollection( { challenges: [notStarted, inProgress, completed] } );

    expect( await challenge( 0 ) ).toEqual( notStarted );
    expect( notStarted ).toMatchObject( { startedDate: null, percentComplete: 0, completedDate: null } );
    expect( await challenge( 1 ) ).toEqual( inProgress );
    // 5 of 20 species
    expect( inProgress ).toMatchObject( { percentComplete: 25, completedDate: null } );
    expect( ( await checkForChallengesCompleted() ).challengeComplete ).toEqual( completed );
  } );

  it( "builds a challenge the app can recount", async () => {
    await seedLocalCollection( {
      challenges: [makeChallenge( { numbersObserved: [0] } )],
      observations: [makeObservation(), makeObservation()],
    } );

    await recalculateChallenges();

    // 2 of 10 species
    expect( await challenge( 0 ) ).toMatchObject( { numbersObserved: [2], percentComplete: 20 } );
  } );

  it( "builds the level every user starts with", async () => {
    const tadpole = makeBadge( { key: "tadpole" } );
    await seedLocalCollection( { badges: [tadpole] } );

    expect( tadpole ).toMatchObject( { earned: true, earnedDate: null } );
    expect( await earnedBadges() ).toMatchObject( { level: tadpole } );
  } );

  it( "builds a badge or level, earned or not", async () => {
    const level = makeBadge( { key: "cub", earnedDate: new Date( "2024-06-01" ) } );
    const nextLevel = makeBadge( { key: "tracker" } );
    await seedLocalCollection( { badges: [level, nextLevel] } );

    expect( await earnedBadges() ).toMatchObject( { level, nextLevelCount: 15 } );
  } );
} );

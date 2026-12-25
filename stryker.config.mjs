// Breaks the domain logic on purpose, one place at a time, and lists the breaks that no test notices
import jestConfig from "./jest.config.ts";

const projects = jestConfig.projects.map( project => ( {
  ...project,
  setupFilesAfterEnv: [...project.setupFilesAfterEnv, "<rootDir>/tests/mutation.setup.ts"],
} ) );

export default {
  mutate: [
    "localCollection/badges.ts",
    "localCollection/challenges.ts",
    "utility/badgeHelpers.ts",
    "utility/challengeHelpers.ts",
    "utility/coordinates.ts",
    "utility/dateHelpers.ts",
    "utility/observationDate.ts",
    "utility/parseExif.ts",
    "utility/taxonId.ts",
  ],
  testRunner: "jest",
  jest: {
    projectType: "custom",
    config: { ...jestConfig, projects },
  },
  coverageAnalysis: "perTest",
  // a break that runs into the limit counts as noticed, and with the default of 5 seconds many did only because jest starts slowly
  timeoutMS: 60_000,
  ignorePatterns: ["android", "fastlane", "ios"],
  clearTextReporter: { allowColor: false, logTests: false, reportTests: false },
  reporters: ["clear-text", "html", "progress"],
};

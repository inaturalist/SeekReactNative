import type { Config } from "jest";

type ProjectConfig = Exclude<NonNullable<Config["projects"]>[number], string>;

const shared = {
  preset: "@react-native/jest-preset",
  // an unrestored console.error spy would otherwise hide errors from later tests
  restoreMocks: true,
  moduleNameMapper: {
    // commonNames dicts are gitignored; CI has no utility/commonNames/index. Matches an import from any folder depth
    "(^|/)utility/commonNames$": "<rootDir>/tests/mocks/commonNames.ts",
  },
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  transformIgnorePatterns: [
    "node_modules/(?!(jest-)?@react-native|react-native|@react-native-community|@react-navigation|i18n-js|@realm|uuid|@shopify/flash-list|fast-check)",
  ],
  setupFiles: [
    "./node_modules/react-native-gesture-handler/jestSetup.js",
    "<rootDir>/tests/worklets.setup.ts",
    "<rootDir>/tests/jest.setup.ts",
  ],
  setupFilesAfterEnv: ["<rootDir>/tests/jest.post-setup.ts"],
} satisfies ProjectConfig;

const config: Config = {
  projects: [
    {
      ...shared,
      displayName: "unit",
      testMatch: ["<rootDir>/tests/unit/**/*.test.{ts,tsx}"],
    },
    {
      ...shared,
      displayName: "integration",
      testMatch: ["<rootDir>/tests/integration/**/*.test.{ts,tsx}"],
      setupFiles: [...shared.setupFiles, "<rootDir>/tests/integration.setup.ts"],
      setupFilesAfterEnv: [...shared.setupFilesAfterEnv, "<rootDir>/tests/integration.post-setup.ts"],
    },
  ],
};

export default config;

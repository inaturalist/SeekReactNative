import type { Config } from "jest";

const config: Config = {
  preset: "@react-native/jest-preset",
  // an unrestored console.error spy would otherwise hide errors from later tests
  restoreMocks: true,
  moduleNameMapper: {
    // commonNames dicts are gitignored; CI has no utility/commonNames/index. Matches an import from any folder depth
    "(^|/)utility/commonNames$": "<rootDir>/tests/mocks/commonNames.ts",
  },
  moduleFileExtensions: ["ts", "tsx", "js", "jsx", "json", "node"],
  transformIgnorePatterns: [
    "node_modules/(?!(jest-)?@react-native|react-native|@react-native-community|@react-navigation|i18n-js|@realm|uuid|@shopify/flash-list)",
  ],
  setupFiles: [
    "./node_modules/react-native-gesture-handler/jestSetup.js",
    "<rootDir>/tests/worklets.setup.ts",
    "<rootDir>/tests/jest.setup.ts",
  ],
  testMatch: ["<rootDir>/tests/**/*.test.{js,ts,tsx}"],
  setupFilesAfterEnv: ["<rootDir>/tests/jest.post-setup.ts"],
};

export default config;

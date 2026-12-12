const noop = () => {};

const extendedLog = {
  debug: noop,
  info: noop,
  warn: noop,
  error: noop,
  debugWithExtra: noop,
  infoWithExtra: noop,
  warnWithExtra: noop,
  errorWithExtra: noop,
};

export const log = {
  extend: jest.fn( () => extendedLog ),
  debug: noop,
  info: noop,
  warn: noop,
  error: noop,
};

export const legacyLogfilePath = "seek-log-legacy.txt";
export const logFileNamePrefix = "seek-log";
export const logFileDirectory = "logs";

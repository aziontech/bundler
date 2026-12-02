export default {
  transform: {
    '^.+\\.ts?$': [
      'ts-jest',
      {
        useESM: true,
      },
    ],
  },
  extensionsToTreatAsEsm: ['.ts'],
  testPathIgnorePatterns: ['/node_modules/'],
  testEnvironment: 'node',
  // limit of each test(). The hooks (install, build, server start) have their own, TIMEOUT in tests/utils/e2e-project.js
  testTimeout: 60 * 1000,
  preset: 'ts-jest',
  testMatch: ['**/?(*.)+(spec|test).[j]s?(x)'],
  globalSetup: '<rootDir>/jest.global.setup.js',
  transformIgnorePatterns: ['<rootDir>/node_modules/'],
};

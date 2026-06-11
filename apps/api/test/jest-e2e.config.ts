import type { Config } from 'jest';

const config: Config = {
  rootDir: '.',
  moduleFileExtensions: ['js', 'json', 'ts'],
  testRegex: '.*\\.e2e-spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': ['ts-jest', { tsconfig: '<rootDir>/../tsconfig.json' }],
  },
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/setup-env.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/../src/$1',
    '^@core/(.*)$': '<rootDir>/../src/core/$1',
    '^@modules/(.*)$': '<rootDir>/../src/modules/$1',
    '^@shared/(.*)$': '<rootDir>/../src/shared/$1',
  },
};

export default config;

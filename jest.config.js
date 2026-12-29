// One Jest configuration for the whole workspace. `pnpm test` runs every *.test.ts(x) file.

// react-router is published as ES modules only, so Jest has to compile it like our own code.
// With pnpm the real path is node_modules/.pnpm/react-router@x/node_modules/react-router/...
const ESM_PACKAGES = ['react-router'];

/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/apps', '<rootDir>/packages'],
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  transform: {
    '^.+\\.(t|j|mj)sx?$': [
      '@swc/jest',
      {
        jsc: {
          parser: { syntax: 'typescript', tsx: true },
          transform: { react: { runtime: 'automatic' } },
          target: 'es2022',
        },
      },
    ],
  },
  transformIgnorePatterns: [`[/\\\\]node_modules[/\\\\](?!(\\.pnpm|${ESM_PACKAGES.join('|')})[/\\\\@])`],
};

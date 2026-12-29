// One Jest configuration for the whole workspace. `pnpm test` runs every *.test.ts(x) file.

/** @type {import('jest').Config} */
module.exports = {
  // jsdom gives the component tests a browser-like document to render into.
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/apps', '<rootDir>/packages'],
  testMatch: ['**/*.test.ts', '**/*.test.tsx'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // TypeScript and JSX are compiled with SWC, the same compiler webpack uses for the apps.
  transform: {
    '^.+\\.tsx?$': [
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
};

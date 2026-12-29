// Webpack settings used by the shell and by both remotes.
// Each app has its own webpack.config.js that adds its Module Federation setup.

/**
 * Packages that must exist only once in the browser, whichever app loads them first.
 * React, the router and react-redux keep state in module scope (contexts, the hook
 * dispatcher), so a second copy would not see the providers rendered by the shell.
 */
const SINGLETON_PACKAGES = [
  'react',
  'react-dom',
  'react-router',
  'antd',
  '@reduxjs/toolkit',
  'react-redux',
];

/**
 * Builds the `shared` option of ModuleFederationPlugin.
 * @param {Record<string, string>} dependencies the `dependencies` of the app's package.json
 */
function sharedSingletons(dependencies) {
  const shared = {};
  for (const name of SINGLETON_PACKAGES) {
    shared[name] = { singleton: true, requiredVersion: dependencies[name] };
  }
  // The workspace package holds the RTK Query API object. All apps must use the same
  // instance, otherwise the remotes would not share the cache that lives in the shell store.
  shared['@demo/shared'] = { singleton: true, requiredVersion: false };
  return shared;
}

/**
 * Base configuration: TypeScript/JSX compilation with SWC and module resolution.
 * Type checking is not done here. It runs separately through `pnpm typecheck`.
 * @param {{ mode: 'development' | 'production' }} options
 */
function createBaseConfig({ mode }) {
  return {
    mode,
    devtool: mode === 'development' ? 'eval-source-map' : 'source-map',
    resolve: {
      extensions: ['.tsx', '.ts', '.js'],
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          exclude: /node_modules/,
          use: {
            loader: 'swc-loader',
            options: {
              jsc: {
                parser: { syntax: 'typescript', tsx: true },
                transform: { react: { runtime: 'automatic' } },
                target: 'es2022',
              },
            },
          },
        },
      ],
    },
    performance: { hints: false },
    stats: 'errors-warnings',
  };
}

module.exports = { createBaseConfig, sharedSingletons };

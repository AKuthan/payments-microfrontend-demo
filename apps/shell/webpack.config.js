const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;
const { createBaseConfig, sharedSingletons } = require('../../webpack.common');
const { dependencies } = require('./package.json');

// Where the shell downloads each remote from. Override these when deploying.
const INVOICES_URL = process.env.INVOICES_REMOTE_URL ?? 'http://localhost:3001';
const PAYMENTS_URL = process.env.PAYMENTS_REMOTE_URL ?? 'http://localhost:3002';

module.exports = (_env, argv) => {
  const mode = argv.mode === 'production' ? 'production' : 'development';

  return {
    ...createBaseConfig({ mode }),
    entry: './src/index.ts',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name].[contenthash].js',
      // Absolute, so that scripts also load on nested routes such as /invoices/inv-0001.
      publicPath: '/',
      clean: true,
    },
    devServer: {
      port: 3000,
      // Serve index.html for every route, so React Router can handle deep links.
      historyApiFallback: true,
      // The browser calls /api on the shell's own origin. The dev server forwards it to the mock API.
      proxy: [{ context: ['/api'], target: 'http://localhost:4000' }],
    },
    plugins: [
      new ModuleFederationPlugin({
        name: 'shell',
        remotes: {
          // "<import name>: <remote container name>@<url of its remoteEntry.js>"
          invoices: `invoices@${INVOICES_URL}/remoteEntry.js`,
          payments: `payments@${PAYMENTS_URL}/remoteEntry.js`,
        },
        shared: sharedSingletons(dependencies),
      }),
      new HtmlWebpackPlugin({ template: './public/index.html' }),
    ],
  };
};

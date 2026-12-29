const path = require('path');
const { ModuleFederationPlugin } = require('webpack').container;
const { createBaseConfig, sharedSingletons } = require('../../webpack.common');
const { dependencies } = require('./package.json');

module.exports = (_env, argv) => {
  const mode = argv.mode === 'production' ? 'production' : 'development';

  return {
    ...createBaseConfig({ mode }),
    entry: './src/index.ts',
    output: {
      path: path.resolve(__dirname, 'dist'),
      // 'auto' makes the remote load its own chunks from wherever remoteEntry.js was served,
      // not from the shell's address.
      publicPath: 'auto',
      clean: true,
    },
    devServer: {
      port: 3002,
      // The shell runs on another origin (localhost:3000) and downloads scripts from here.
      headers: { 'Access-Control-Allow-Origin': '*' },
    },
    plugins: [
      new ModuleFederationPlugin({
        name: 'payments',
        // The file the shell downloads first. It lists what this remote exposes and shares.
        filename: 'remoteEntry.js',
        exposes: {
          './PaymentsApp': './src/PaymentsApp',
        },
        shared: sharedSingletons(dependencies),
      }),
    ],
  };
};

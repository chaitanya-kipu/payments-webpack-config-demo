import path from 'path';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import ModuleFederationPlugin from 'webpack/lib/container/ModuleFederationPlugin.js';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default (env, argv) => {
  const isProduction = argv.mode === 'production';

  return {
    mode: isProduction ? 'production' : 'development',
    entry: './src/main.tsx',

    devServer: {
      port: 3002,
      server: fs.existsSync('../localhost-key.pem') && fs.existsSync('../localhost.pem') ? {
        type: 'https',
        options: {
          key: fs.readFileSync('../localhost-key.pem'),
          cert: fs.readFileSync('../localhost.pem'),
        },
      } : 'http',
      allowedHosts: 'all',
      hot: true,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
        'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization',
      },
    },

    module: {
      rules: [
        {
          test: /\.(js|jsx|ts|tsx)$/,
          exclude: /node_modules/,
          use: {
            loader: 'babel-loader',
            options: {
              presets: [
                '@babel/preset-env',
                ['@babel/preset-react', { runtime: 'automatic' }],
                '@babel/preset-typescript',
              ],
              cacheDirectory: true,
            },
          },
        },
        {
          test: /\.css$/,
          use: ['style-loader', 'css-loader'],
        },
        {
          test: /\.(png|jpg|jpeg|gif|svg)$/,
          type: 'asset/resource',
        },
      ],
    },

    plugins: [
      new ModuleFederationPlugin({
        name: 'kipuPaymentsModules',
        filename: 'remoteEntry.js',
        exposes: {
          './TerminalPaymentForm': './src/exports/TerminalPaymentForm',
          './OnlinePaymentWithConfirmation': './src/exports/OnlinePayment',
          './OnlinePaymentWithCustomAmount': './src/exports/OnlinePaymentWithCustomAmount',
          './AccountManagement': './src/exports/AccountManagement',
          './CreateAccount': './src/exports/CreateAccount',
          './UpdateAccount': './src/exports/UpdateAccount',
        },
        shared: {
          react: {
            singleton: true,
            requiredVersion: '^19.1.0',
          },
          'react-dom': {
            singleton: true,
            requiredVersion: '^19.1.0',
          },
          'react/jsx-runtime': {
            singleton: true,
          },
        },
      }),
      new HtmlWebpackPlugin({
        template: './index.html',
      }),
    ],

    resolve: {
      extensions: ['.js', '.jsx', '.ts', '.tsx'],
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },

    output: {
      filename: '[name].[contenthash].js',
      path: path.resolve(__dirname, 'dist-webpack'),
      publicPath: 'auto',
      uniqueName: 'kipuPaymentsModules',
      clean: true,
    },

    optimization: {
      minimize: isProduction,
      splitChunks: {
        chunks: 'async',
      },
    },

    watchOptions: {
      ignored: /node_modules/,
    },
  };
};

/*
 * Copyright 2024 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

const path = require('path');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CompressionPlugin = require('compression-webpack-plugin');
// const { SubresourceIntegrityPlugin } = require('webpack-subresource-integrity');
const { SubresourceIntegrityPlugin } = require('@sowtame/webpack-subresource-integrity');
const TerserPlugin = require('terser-webpack-plugin');
const CssMinimizerPlugin = require('css-minimizer-webpack-plugin');

// the styles of the libraries loaded on demand stay in the chunks of these libraries
const LAZY_LIBRARIES_REGEXP =
  /[\\/]node_modules[\\/](swagger-ui-react|video\.js|perf-cascade)[\\/]/;

const isSharedStyle = (module) => {
  const resource = module.nameForCondition?.() || '';

  return resource.endsWith('.css') && !LAZY_LIBRARIES_REGEXP.test(resource);
};

module.exports = {
  mode: 'production',
  output: {
    crossOriginLoading: 'anonymous',
  },
  module: {
    rules: [
      {
        test: /\.css$/,
        include: /node_modules/,
        use: [MiniCssExtractPlugin.loader, 'css-loader'],
      },
      {
        test: /\.(sa|sc)ss$/,
        exclude: /node_modules/,
        use: [
          MiniCssExtractPlugin.loader,
          {
            loader: 'css-loader',
            options: {
              modules: {
                namedExport: false,
                exportLocalsConvention: 'as-is',
                localIdentName: '[name]__[local]--[contenthash:base64:5]',
              },
              importLoaders: 1,
            },
          },
          'postcss-loader',
          'sass-loader',
          {
            loader: 'sass-resources-loader',
            options: {
              resources: path.resolve(__dirname, '../src/common/css/variables/**/*.scss'),
            },
          },
        ],
      },
    ],
  },
  plugins: [
    new MiniCssExtractPlugin({
      filename: '[name].[contenthash:6].css',
    }),
    new CompressionPlugin({
      algorithm: 'gzip',
      threshold: 10240,
      minRatio: 0.8,
    }),
    // TODO: wait until https://github.com/waysact/webpack-subresource-integrity/issues/176 will be resolved
    // TODO: we are forced to use it because of webpack-subresource-integrity has not introduced the fix yet
    // Patched @sowtame/webpack-subresource-integrity: findChunks no longer skips wmfSharedChunk so MF chunk hashes are resolved.
    new SubresourceIntegrityPlugin({
      hashFuncNames: ['sha256', 'sha384'],
      hashLoading: 'lazy',
    }),
  ],
  optimization: {
    minimize: true,
    minimizer: [
      new TerserPlugin({
        terserOptions: {
          format: {
            comments: false,
          },
        },
        extractComments: false,
      }),
      new CssMinimizerPlugin({
        minimizerOptions: {
          preset: [
            'default',
            {
              discardComments: { removeAll: true },
            },
          ],
        },
      }),
    ],
    splitChunks: {
      cacheGroups: {
        styles: {
          name: 'styles',
          test: isSharedStyle,
          chunks: 'all',
          enforce: true,
        },
      },
    },
  },
  performance: {
    hints: false,
  },
};

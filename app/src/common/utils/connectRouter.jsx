/*
 * Copyright 2019 EPAM Systems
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

import { connect } from 'react-redux';
import { defaultMemoize } from 'reselect';
import { pagePropertiesSelector, updatePagePropertiesAction } from 'controllers/pages';
import {
  createNamespacedQuery,
  extractNamespacedQuery,
  mergeNamespacedQuery,
} from './routingUtils';
import { omit } from './omit';

const takeAll = (x) => ({ ...x });

const createUpdaters = (queryUpdaters, dispatch) =>
  Object.keys(queryUpdaters).reduce(
    (acc, key) => ({
      ...acc,
      // the updater changes only together with the query, so it does not re-render the component
      [key]: defaultMemoize((namespace, oldQuery) => (...args) => {
        dispatch(
          updatePagePropertiesAction(
            createNamespacedQuery(
              mergeNamespacedQuery(oldQuery, queryUpdaters[key](...args), namespace),
              namespace,
            ),
          ),
        );
      }),
    }),
    {},
  );

export const connectRouter =
  (mapURLParamsToProps = takeAll, queryUpdaters = {}, options = {}) =>
  (WrappedComponent) =>
    connect(
      // a factory: every component instance keeps its own parsed query
      () => {
        // The query is parsed once per location change. A new object on each call would re-render
        // the component on every store change.
        const getQueryProps = defaultMemoize((pageProperties, namespace) => {
          const namespacedQuery = namespace
            ? extractNamespacedQuery(pageProperties, namespace)
            : pageProperties;
          return {
            namespace,
            ...mapURLParamsToProps(namespacedQuery),
            namespacedQuery,
          };
        });

        return (state, ownProps) => {
          let namespace = options.namespace || ownProps.namespace;
          const namespaceSelector = options.namespaceSelector || ownProps.namespaceSelector;
          if (!options.namespace && namespaceSelector) {
            namespace = namespaceSelector(state, options.offset);
          }
          return getQueryProps(pagePropertiesSelector(state), namespace);
        };
      },
      (dispatch) => createUpdaters(queryUpdaters, dispatch),
      (stateProps, dispatchProps, ownProps) => ({
        ...omit(stateProps, ['namespace', 'namespacedQuery', 'namespaceSelector']),
        ...ownProps,
        ...Object.keys(queryUpdaters).reduce(
          (acc, key) => ({
            ...acc,
            [key]: acc[key](stateProps.namespace, stateProps.namespacedQuery),
          }),
          dispatchProps,
        ),
      }),
    )(WrappedComponent);

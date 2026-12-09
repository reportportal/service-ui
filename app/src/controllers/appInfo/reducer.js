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

import { fetchReducer, FETCH_ERROR } from 'controllers/fetch';
import { queueReducers } from 'common/utils';
import { APP_INFO_NAMESPACE, UPDATE_API_EXTENSIONS_RESULT } from './constants';

const apiExtensionResultReducer = (state = {}, { type, payload }) => {
  switch (type) {
    case UPDATE_API_EXTENSIONS_RESULT:
      return {
        ...state,
        api: {
          ...state.api,
          extensions: {
            ...state.api?.extensions,
            result: {
              ...state.api?.extensions?.result,
              [payload.key]: payload.value,
            },
          },
        },
      };
    default:
      return state;
  }
};

const appInfoFetchReducer = fetchReducer(APP_INFO_NAMESPACE, { initialState: {} });

// meta.keepState: the fetch saga asks to keep the loaded info on a failed signed-in refetch
const keepStateOnErrorReducer = (state, action) =>
  action.type === FETCH_ERROR && action.meta?.namespace === APP_INFO_NAMESPACE && action.meta.keepState
    ? state
    : appInfoFetchReducer(state, action);

export const appInfoReducer = queueReducers(keepStateOnErrorReducer, apiExtensionResultReducer);

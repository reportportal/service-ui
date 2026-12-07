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

import { combineReducers } from 'redux';
import { fetchReducer } from 'controllers/fetch';
import {
  SAUCE_LABS_LOGS_NAMESPACE,
  SAUCE_LABS_ASSETS_NAMESPACE,
  SAUCE_LABS_TOKEN_NAMESPACE,
  JOB_INFO_NAMESPACE,
  UPDATE_LOADING_ACTION,
  RESET_SAUCE_LABS_RESULTS_ACTION,
} from './constants';

const loadingReducer = (state = false, { type, payload }) => {
  switch (type) {
    case UPDATE_LOADING_ACTION:
      return payload;
    default:
      return state;
  }
};

// Command results of a job are dropped when they cannot be loaded for the next one.
const resettable = (reducer) => (state, action) =>
  reducer(action.type === RESET_SAUCE_LABS_RESULTS_ACTION ? undefined : state, action);

export const sauceLabsReducer = combineReducers({
  authToken: fetchReducer(SAUCE_LABS_TOKEN_NAMESPACE, { initialState: '', contentPath: 'token' }),
  assets: resettable(fetchReducer(SAUCE_LABS_ASSETS_NAMESPACE, { initialState: {} })),
  jobInfo: resettable(fetchReducer(JOB_INFO_NAMESPACE, { initialState: {} })),
  logs: resettable(fetchReducer(SAUCE_LABS_LOGS_NAMESPACE)),
  loading: loadingReducer,
});

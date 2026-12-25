/*
 * Copyright 2022 EPAM Systems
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
import { applyMiddleware, combineReducers, createStore } from 'redux';
import { demoDataReducer } from 'controllers/demoData/reducer';

// A store with the demo data state and an open project, which records every action dispatched to it
export const createDemoDataTestStore = (projectKey = 'demo_project') => {
  const actions = [];
  const record = () => (next) => (action) => {
    actions.push(action);
    return next(action);
  };
  const setProject = 'TEST_SET_PROJECT';
  const project = (state = { info: { projectKey } }, action) =>
    action.type === setProject ? { info: { projectKey: action.payload } } : state;
  const store = createStore(
    combineReducers({ demoData: demoDataReducer, project }),
    applyMiddleware(record),
  );
  return {
    store,
    dispatched: (type) => actions.filter((action) => action.type === type),
    openProject: (key) => store.dispatch({ type: setProject, payload: key }),
  };
};

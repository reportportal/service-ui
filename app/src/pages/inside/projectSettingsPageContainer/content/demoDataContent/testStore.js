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
import createSagaMiddleware from 'redux-saga';
import { demoDataReducer } from 'controllers/demoData/reducer';
import { demoDataSagas } from 'controllers/demoData/sagas';

// A store with the demo data state, an open project, a user and an organization, which records every action
// dispatched to it; with sagas, the demo data sagas run in it
export const createDemoDataTestStore = (
  projectKey = 'demo_project',
  { sagas = false, userRole = 'USER', orgId = 1 } = {},
) => {
  const actions = [];
  const record = () => (next) => (action) => {
    actions.push(action);
    return next(action);
  };
  const setProject = 'TEST_SET_PROJECT';
  const project = (state = { info: { projectKey } }, action) =>
    action.type === setProject ? { info: { projectKey: action.payload } } : state;
  const user = (state = { info: { userRole } }) => state;
  const organizations = (state = { organization: { activeOrganization: { id: orgId } } }) => state;
  const sagaMiddleware = createSagaMiddleware();
  const store = createStore(
    combineReducers({ demoData: demoDataReducer, project, user, organizations }),
    applyMiddleware(record, sagaMiddleware),
  );
  if (sagas) {
    sagaMiddleware.run(demoDataSagas);
  }
  return {
    store,
    dispatched: (type) => actions.filter((action) => action.type === type),
    openProject: (key) => store.dispatch({ type: setProject, payload: key }),
  };
};

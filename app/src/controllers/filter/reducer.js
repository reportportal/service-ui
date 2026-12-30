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
import { paginationReducer } from 'controllers/pagination';
import { loadingReducer } from 'controllers/loading';
import { FETCH_PROJECT_PREFERENCES_ERROR } from 'controllers/project/constants';
import {
  NAMESPACE,
  FETCH_USER_FILTERS_SUCCESS,
  UPDATE_FILTER_CONDITIONS,
  ADD_FILTER,
  UPDATE_FILTER_SUCCESS,
  REMOVE_FILTER,
  UPDATE_FILTER_ORDERS,
  SET_PAGE_LOADING,
} from './constants';
import { updateFilter } from './utils';

const updateFilterConditions = (filters, filterId, conditions) => {
  const filter = filters.find((item) => item.id === filterId);
  return updateFilter(filters, { ...filter, conditions });
};

const updateFilterOrders = (filters, filterId, orders) => {
  const filter = filters.find((item) => item.id === filterId);
  return updateFilter(filters, { ...filter, orders });
};

// a save that finished after the conditions or orders were edited on the launches page: take the saved
// filter (e.g. its new name) but keep the edited conditions and orders
const mergeSavedFilter = (filters, savedFilter) => {
  const draft = filters.find((item) => item.id === savedFilter.id);
  if (!draft) {
    return filters;
  }
  return updateFilter(filters, {
    ...savedFilter,
    conditions: draft.conditions,
    orders: draft.orders,
  });
};

export const launchesFiltersReducer = (
  state = [],
  { type = '', payload = {}, meta: { oldId, keepDraft } = {} },
) => {
  switch (type) {
    case FETCH_USER_FILTERS_SUCCESS: {
      const unsavedFilters = state.filter(({ id }) => id < 0);

      return [...payload, ...unsavedFilters];
    }
    case UPDATE_FILTER_CONDITIONS:
      return updateFilterConditions(state, payload.filterId, payload.conditions);
    case UPDATE_FILTER_ORDERS:
      return updateFilterOrders(state, payload.filterId, payload.orders);
    case UPDATE_FILTER_SUCCESS:
      return keepDraft ? mergeSavedFilter(state, payload) : updateFilter(state, payload, oldId);
    case ADD_FILTER:
      return [...state, payload];
    case REMOVE_FILTER:
      return state.filter((filter) => filter.id !== payload);
    default:
      return state;
  }
};

export const launchesFiltersReadyReducer = (state = false, { type = '' }) => {
  switch (type) {
    // a failed request also ends the wait, otherwise the pages waiting for the filters hang
    case FETCH_USER_FILTERS_SUCCESS:
    case FETCH_PROJECT_PREFERENCES_ERROR:
      return true;
    default:
      return state;
  }
};

export const pageLoadingReducer = (state = false, { type = '', payload = {} }) => {
  switch (type) {
    case SET_PAGE_LOADING:
      return payload;
    default:
      return state;
  }
};

export const filterReducer = combineReducers({
  filters: fetchReducer(NAMESPACE, { contentPath: 'content' }),
  pagination: paginationReducer(NAMESPACE),
  loading: loadingReducer(NAMESPACE),
  pageLoading: pageLoadingReducer,
  launchesFilters: launchesFiltersReducer,
  launchesFiltersReady: launchesFiltersReadyReducer,
});

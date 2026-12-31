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

import {
  pagePropertiesSelector,
  createQueryParametersSelector,
  PROJECT_DASHBOARD_ITEM_PAGE,
} from 'controllers/pages';
import { activeProjectSelector } from 'controllers/user';
import { DEFAULT_SORTING } from './constants';

const domainSelector = (state) => state.dashboards || {};
export const loadingSelector = (state) => domainSelector(state).loading || false;
export const dashboardItemsSelector = (state) => domainSelector(state).dashboards;

export const dashboardGridTypeSelector = (state) => domainSelector(state).gridType;

export const activeDashboardItemSelector = (state) => domainSelector(state).activeDashboardItem;

// all dashboards of the project: during a search the pagination counts only the matches
export const totalDashboardsSelector = (state) =>
  domainSelector(state).unfilteredTotal ?? domainSelector(state).pagination.totalElements ?? 0;

export const dashboardFullWidthModeSelector = (state) => domainSelector(state).fullWidthMode;

export const dashboardFullScreenModeSelector = (state) => domainSelector(state).fullScreenMode;

export const querySelector = createQueryParametersSelector({ defaultSorting: DEFAULT_SORTING });

export const dashboardPaginationSelector = (state) => domainSelector(state).pagination;

export const getDashboardItemPageLinkSelector = (state) => (dashboardId) => {
  const { organizationSlug, projectSlug } = activeProjectSelector(state);
  const queryParams = pagePropertiesSelector(state);

  return {
    type: PROJECT_DASHBOARD_ITEM_PAGE,
    payload: { organizationSlug, projectSlug, dashboardId },
    meta: {
      query: queryParams,
    },
  };
};

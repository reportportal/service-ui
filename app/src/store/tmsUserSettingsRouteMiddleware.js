/*
 * Copyright 2026 EPAM Systems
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
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import { TMS_PAGES } from 'controllers/pages';
import { activeProjectSelector } from 'controllers/user';
import { getPendingTmsUserSettingsSync } from 'controllers/tmsUserSettings/sagas';
import { ROUTE_ACTION_TYPES } from 'routes/routesMap';
import { stringEqual } from 'common/utils/stringUtils';

/**
 * The TMS pages read their list settings from local storage when they are opened. While the settings
 * of the active project are being loaded, the route action of a TMS page is held, unless the user
 * moves on. The other pages do not wait. The loading has a time limit.
 * Must run before organizationProjectRouteMiddleware to see every navigation.
 */
export const tmsUserSettingsRouteMiddleware = ({ dispatch, getState }) => {
  let latestRouteAction = null;

  return (next) => (action) => {
    if (!ROUTE_ACTION_TYPES.has(action.type)) {
      return next(action);
    }
    latestRouteAction = action;

    const settingsSync = TMS_PAGES.has(action.type) ? getPendingTmsUserSettingsSync() : null;
    if (settingsSync === null) {
      return next(action);
    }

    const { organizationSlug, projectSlug } = activeProjectSelector(getState());
    const isActiveProject =
      stringEqual(organizationSlug, action.payload?.organizationSlug) &&
      stringEqual(projectSlug, action.payload?.projectSlug);
    if (!isActiveProject) {
      return next(action);
    }

    const openPage = () => {
      if (latestRouteAction === action) {
        dispatch(action);
      }
    };
    // the page is opened also if the settings cannot be loaded
    settingsSync.then(openPage, openPage);

    return undefined;
  };
};

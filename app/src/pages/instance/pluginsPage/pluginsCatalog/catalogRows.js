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
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { filterRows, isMarketplaceTrusted, mergeInstalledRows, sortByGroupAndName } from './utils';

// The Installed half as the list shows it: the local plugins paired with the catalogue's verdict,
// narrowed by the chip and the query here, since the local list is not filtered by the server.
export const getInstalledRows = ({
  installedPlugins,
  marketplaceInstalled,
  marketplaceTrusted,
  configuredPlugins = null,
  activeCategory,
  query,
}) =>
  filterRows(
    mergeInstalledRows(installedPlugins, marketplaceInstalled, marketplaceTrusted, configuredPlugins),
    activeCategory,
    query,
  ).sort(sortByGroupAndName);

/**
 * Catalog. List. No Search Results: a settled answer to a typed query that matched nothing in
 * either group. The page drops its Categories row then, as drawn. A chip alone that matches
 * nothing keeps the chips, the only way back to the other categories; a request in flight shows
 * the loader under the chips, and a failure is explained by its alert, not by a zero state.
 */
export const isSearchWithoutResults = ({
  installedPlugins,
  marketplaceInstalled,
  availablePlugins,
  loading = false,
  offline = false,
  failed = false,
  configuredPlugins = null,
  activeCategory,
  query,
}) => {
  if (loading || failed || query.trim().length === 0) {
    return false;
  }

  const marketplaceTrusted = isMarketplaceTrusted({ offline, failed });
  const hasAvailable = marketplaceTrusted && availablePlugins.length > 0;

  return (
    !hasAvailable &&
    getInstalledRows({
      installedPlugins,
      marketplaceInstalled,
      marketplaceTrusted,
      configuredPlugins,
      activeCategory,
      query,
    }).length === 0
  );
};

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

import { activeOrganizationSelector } from 'controllers/organization/selectors';
import { projectInfoSelector } from 'controllers/project/selectors/typed-selectors';
import {
  urlOrganizationSlugSelector,
  urlProjectSlugSelector,
} from 'controllers/pages/typed-selectors';

/*
 * Name of the project (on project pages) or organization (on organization pages) for the tab title.
 * Project and organization info stay in the store after navigation, so the name is taken only when
 * it belongs to the slug from URL. While the new one is loading there is no name in the title.
 */
type State = Parameters<typeof projectInfoSelector>[0] &
  Parameters<typeof urlProjectSlugSelector>[0];

export const contextNameSelector = (state: State): string => {
  const projectSlug = urlProjectSlugSelector(state);

  if (projectSlug) {
    const { projectSlug: loadedSlug, projectName } = projectInfoSelector(state);

    return loadedSlug === projectSlug ? projectName || '' : '';
  }

  const organizationSlug = urlOrganizationSlugSelector(state);

  if (organizationSlug) {
    const { slug, name } = activeOrganizationSelector(state) as { slug?: string; name?: string };

    return slug === organizationSlug ? name || '' : '';
  }

  return '';
};

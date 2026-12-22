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

import { pageSelector } from 'controllers/pages';
import { PAGE_TITLES } from './pageTitles';
import { formatDocumentTitle } from './formatDocumentTitle';

/*
 * Title for analytics events. Google Analytics takes `page_title` from document.title by default,
 * and the tab title can contain user data (project, launch, test names).
 * This one has only static section names, always in English, so reports don't depend on locale.
 */
export const getAnalyticsPageTitle = (page?: string): string =>
  formatDocumentTitle(
    (PAGE_TITLES[page] ?? []).map(({ defaultMessage }) =>
      typeof defaultMessage === 'string' ? defaultMessage : '',
    ),
  );

export const analyticsPageTitleSelector = (state: unknown): string =>
  getAnalyticsPageTitle(pageSelector(state) as string | undefined);

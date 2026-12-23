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

import { useEffect } from 'react';
import { shallowEqual, useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import { pageSelector } from 'controllers/pages';
import { PAGE_TITLES } from './pageTitles';
import { formatDocumentTitle } from './formatDocumentTitle';
import { contextNameSelector } from './contextNameSelector';
import { entityNamesSelector } from './entityNamesSelector';
import { subPageTitleSelector } from './subPageTitleSelector';
import { PageAnnouncer } from './pageAnnouncer';
import { PRODUCT_TITLE } from './constants';

export const DocumentTitle = () => {
  const { formatMessage } = useIntl();
  const page = useSelector(pageSelector) as string | undefined;
  const contextName = useSelector(contextNameSelector);
  const entityNames: string[] = useSelector(entityNamesSelector, shallowEqual);
  const subPage = useSelector(subPageTitleSelector);

  const sectionParts = (PAGE_TITLES[page] ?? []).map((part) => formatMessage(part));
  const subPageTitle = typeof subPage === 'string' ? subPage : subPage && formatMessage(subPage);
  // An opened entity replaces the generic section name: "Login suite · Log · nightly #71".
  const parts = entityNames.length
    ? [entityNames[0], ...sectionParts.slice(0, -1), ...entityNames.slice(1), contextName]
    : [subPageTitle, ...sectionParts, contextName];
  const title = formatDocumentTitle(parts);
  // read as a phrase, without separators and product name
  const announcement = parts.filter(Boolean).join(', ') || PRODUCT_TITLE;

  useEffect(() => {
    document.title = title;
  }, [title]);

  return <PageAnnouncer message={announcement} />;
};

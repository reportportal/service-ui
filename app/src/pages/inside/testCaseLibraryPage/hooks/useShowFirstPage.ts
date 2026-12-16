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

import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { stringify } from 'qs';
import { push } from 'redux-first-router';

import {
  locationQuerySelector,
  payloadSelector,
  urlFolderIdSelector,
  urlOrganizationSlugSelector,
  urlProjectSlugSelector,
} from 'controllers/pages';
import {
  getAllTestCasesAction,
  getTestCaseByFolderIdAction,
  testCasesPageSelector,
} from 'controllers/testCase';

import { getTestCaseRequestParams } from '../utils';

/**
 * Shows the first page of the list with its search and filters. After a bulk delete of "all"
 * test cases the current page may no longer exist, while the excluded ones remain on the first.
 */
export const useShowFirstPage = () => {
  const dispatch = useDispatch();
  const query = useSelector(locationQuerySelector);
  const urlFolderId = useSelector(urlFolderIdSelector);
  const testCasesPageData = useSelector(testCasesPageSelector);
  const { testCasePageRoute = '' } = useSelector(payloadSelector);
  const organizationSlug = useSelector(urlOrganizationSlugSelector);
  const projectSlug = useSelector(urlProjectSlugSelector);

  return useCallback(() => {
    if (Number(query?.offset)) {
      // The list reloads when the offset in the URL changes
      push(
        `/organizations/${organizationSlug}/projects/${projectSlug}/testLibrary/${testCasePageRoute}${stringify(
          { ...query, offset: 0 },
          { addQueryPrefix: true },
        )}`,
      );

      return;
    }

    const params = {
      offset: 0,
      limit: getTestCaseRequestParams(testCasesPageData).limit,
      testCasesSearchParams: query?.testCasesSearchParams,
      filterPriorities: query?.filterPriorities,
      filterTags: query?.filterTags,
      filterRequirements: query?.filterRequirements,
      filterSearch: query?.filterSearch,
    };

    dispatch(
      urlFolderId
        ? getTestCaseByFolderIdAction({ folderId: Number(urlFolderId), ...params })
        : getAllTestCasesAction(params),
    );
  }, [
    dispatch,
    query,
    urlFolderId,
    testCasesPageData,
    testCasePageRoute,
    organizationSlug,
    projectSlug,
  ]);
};

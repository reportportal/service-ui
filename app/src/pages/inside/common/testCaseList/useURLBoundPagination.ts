/*
 * Copyright 2025 EPAM Systems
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

import { useSelector } from 'react-redux';
import { useCallback, useLayoutEffect } from 'react';
import { push } from 'redux-first-router';
import { stringify } from 'qs';
import { isNotNil } from 'es-toolkit';

import { usePagination } from 'hooks/usePagination';
import { locationQuerySelector } from 'controllers/pages';
import { PaginationOffsetLimit } from 'types/common';
import type { PageInfo } from 'controllers/testPlan/types';
import { getAllowedPageSize } from 'pages/inside/common/paginationUtils';

type UseURLBoundPagination = {
  pageData: PageInfo;
  defaultQueryParams: PaginationOffsetLimit;
  namespace: string;
  shouldSaveUserPreferences: boolean;
  baseUrl: string;
  // When given, a saved or URL page size outside these options falls back to the default.
  pageSizeOptions?: number[];
};

export const useURLBoundPagination = ({
  pageData,
  defaultQueryParams,
  namespace,
  shouldSaveUserPreferences,
  baseUrl,
  pageSizeOptions,
}: UseURLBoundPagination) => {
  const initialPageNumber = 1;
  const query = useSelector(locationQuerySelector);
  const { captions, activePage, pageSize, totalPages, setActivePage, changePageSize } =
    usePagination({
      totalItems: pageData?.totalElements,
      itemsPerPage: defaultQueryParams.limit,
      namespace,
      shouldSaveUserPreferences,
      pageSizeOptions,
    });

  useLayoutEffect(() => {
    if (isNotNil(query?.offset) && isNotNil(query?.limit)) {
      const limit = pageSizeOptions
        ? getAllowedPageSize(query.limit, defaultQueryParams.limit, pageSizeOptions)
        : Number(query.limit);

      changePageSize(limit);
      setActivePage(Math.floor(Number(query.offset) / limit + 1));
    } else {
      setActivePage(initialPageNumber);
    }
  }, [
    query?.offset,
    query?.limit,
    changePageSize,
    setActivePage,
    pageSizeOptions,
    defaultQueryParams.limit,
  ]);

  const changeUrlParams = ({ limit, offset }: PaginationOffsetLimit): void => {
    const queryParams = {
      ...query,
      offset,
      limit,
    };
    const url = `${baseUrl}${stringify(queryParams, { addQueryPrefix: true })}`;

    push(url);
  };

  const setPageNumber = (page: number): void => {
    const offset = (page - 1) * pageSize;

    if (offset !== Number(query?.offset)) {
      changeUrlParams({ limit: pageSize, offset });
    }
  };

  const setPageSize = (pageSize: number): void => {
    if (pageSize !== Number(query?.limit)) {
      changeUrlParams({ limit: pageSize, offset: defaultQueryParams.offset });
    }
  };

  const resetToFirstPage = useCallback((): void => {
    const targetOffset = defaultQueryParams.offset;

    if (Number(query?.offset) !== Number(targetOffset)) {
      const queryParams = {
        ...query,
        offset: targetOffset,
        limit: pageSize,
      };
      const url = `${baseUrl}${stringify(queryParams, { addQueryPrefix: true })}`;

      push(url);
    }
  }, [baseUrl, defaultQueryParams.offset, pageSize, query]);

  const offset = (activePage - 1) * pageSize;

  return {
    setPageNumber,
    setPageSize,
    resetToFirstPage,
    captions,
    activePage,
    offset,
    pageSize,
    totalPages,
  };
};

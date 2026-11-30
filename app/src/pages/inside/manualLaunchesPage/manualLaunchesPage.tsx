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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { useSelector, useDispatch } from 'react-redux';
import { useTracking } from 'react-tracking';
import { isEmpty } from 'es-toolkit/compat';
import { isNil } from 'es-toolkit';
import {
  Button,
  RefreshIcon,
  Pagination,
  FilterOutlineIcon,
  FilterFilledIcon,
  ClearIcon,
} from '@reportportal/ui-kit';

import { projectNameSelector } from 'controllers/project';
import { importantLaunchesEnabledSelector } from 'controllers/appInfo';
import { SettingsLayout } from 'layouts/settingsLayout';
import { createClassnames, debounce } from 'common/utils';
import { MANUAL_LAUNCHES_FILTER_URL_KEYS } from 'common/manualLaunches/manualLaunchesFilterUrl';
import { SEARCH_DELAY } from 'common/constants/delayTime';
import { ScrollWrapper } from 'components/main/scrollWrapper';
import { PreservedText } from 'components/preservedText';
import {
  PROJECT_DASHBOARD_PAGE,
  urlOrganizationAndProjectSelector,
  locationSelector,
  updatePagePropertiesAction,
} from 'controllers/pages';
import { ProjectDetails } from 'pages/organization/constants';
import {
  manualLaunchContentSelector,
  isLoadingSelector,
  manualLaunchPageSelector,
  getManualLaunchesAction,
  MANUAL_LAUNCHES_NAMESPACE,
  defaultManualLaunchesQueryParams,
} from 'controllers/manualLaunch';
import { SearchField } from 'components/fields/searchField';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { MANUAL_LAUNCHES_PAGE_EVENTS } from 'components/main/analytics/events/ga4Events/manualLaunchesPageEvents';
import { PAGE_VIEW_CONTENT_TYPE } from 'components/main/analytics/events/common/ga4Utils';

import { messages } from './messages';
import { ManualLaunchesPageContent } from './manualLaunchesPageContent';
import { useCreateManualLaunchModal, createManualLaunchMessages } from './createManualLaunchModal';
import { commonMessages } from '../testPlansPage/commonMessages';
import { ITEMS_PER_PAGE_OPTIONS } from './manualLaunchesList/contants';
import { useURLBoundPagination } from '../common/testCaseList/useURLBoundPagination';
import { DEFAULT_CURRENT_PAGE } from '../common/testCaseList/configUtils';
import { BetaBadge } from '../common/betaBadge';
import { PageHeaderWithBreadcrumbsAndActions } from '../common/pageHeaderWithBreadcrumbsAndActions';
import {
  ManualLaunchesFilterSidePanel,
  EMPTY_FILTER,
  filterSidePanelMessages,
  buildManualLaunchesBackendFilterParams,
  buildURLQueryFromFilters,
  parseFiltersFromURLQuery,
  type ManualLaunchesFilterPayload,
} from './manualLaunchesFilterSidePanel';

import styles from './manualLaunchesPage.scss';

const cx = createClassnames(styles);

export const ManualLaunchesPage = () => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const { trackEvent } = useTracking();

  const projectName = useSelector(projectNameSelector);
  const content = useSelector(manualLaunchContentSelector);
  const pageInfo = useSelector(manualLaunchPageSelector);
  const isLoading = useSelector(isLoadingSelector);
  const { organizationSlug, projectSlug } = useSelector(
    urlOrganizationAndProjectSelector,
  ) as ProjectDetails;
  const location = useSelector(locationSelector);
  const isImportantLaunchesEnabled = useSelector(importantLaunchesEnabledSelector);
  const { canCreateManualLaunch } = useUserPermissions();

  const appliedSearchQuery = location?.query?.searchQuery || '';
  const [searchValue, setSearchValue] = useState(appliedSearchQuery);
  const searchSessionTrackedRef = useRef(false);
  const [isFilterSidePanelVisible, setIsFilterSidePanelVisible] = useState(false);
  const appliedFilters = useMemo<ManualLaunchesFilterPayload>(
    () => {
      const parsedFilters = parseFiltersFromURLQuery(location?.query);

      return isImportantLaunchesEnabled
        ? parsedFilters
        : { ...parsedFilters, importance: EMPTY_FILTER.importance };
    },
    [location?.query, isImportantLaunchesEnabled],
  );

  const activeFiltersCount = useMemo(() => {
    let count = 0;

    if (!isEmpty(appliedFilters.statuses)) count += 1;
    if (appliedFilters.completion !== EMPTY_FILTER.completion) count += 1;
    if (appliedFilters.importance !== EMPTY_FILTER.importance) count += 1;
    if (appliedFilters.startTime !== null) count += 1;
    if (appliedFilters.testPlan !== null) count += 1;
    if (!isEmpty(appliedFilters.attributes)) count += 1;

    return count;
  }, [appliedFilters]);

  const hasActiveFilters = activeFiltersCount > 0;

  useEffect(() => {
    setSearchValue(appliedSearchQuery);
  }, [appliedSearchQuery]);

  const hasTrackedViewRef = useRef(false);

  useEffect(() => {
    if (hasTrackedViewRef.current || isLoading || isNil(content)) {
      return;
    }
    hasTrackedViewRef.current = true;
    trackEvent(
      MANUAL_LAUNCHES_PAGE_EVENTS.viewManualLaunchesPage(
        isEmpty(content) ? PAGE_VIEW_CONTENT_TYPE.EMPTY : PAGE_VIEW_CONTENT_TYPE.POPULATED,
      ),
    );
  }, [content, isLoading, trackEvent]);

  const isSearchLoading = searchValue.trim() !== appliedSearchQuery || isLoading;

  const debouncedUpdateSearch = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs
      debounce((value: string) => {
        const trimmed = value.trim();

        if (trimmed && !searchSessionTrackedRef.current) {
          trackEvent(MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_SEARCH_MANUAL_LAUNCHES);
          searchSessionTrackedRef.current = true;
        }
        if (!trimmed) {
          searchSessionTrackedRef.current = false;
        }

        dispatch(
          updatePagePropertiesAction({
            searchQuery: trimmed,
            ...(trimmed !== appliedSearchQuery && { offset: 0 }),
          }),
        );
      }, SEARCH_DELAY),
    [dispatch, appliedSearchQuery, trackEvent],
  );

  const handleFilterChange = useCallback(
    (value: string) => {
      debouncedUpdateSearch(value);
    },
    [debouncedUpdateSearch],
  );

  const {
    activePage,
    pageSize,
    setPageNumber,
    setPageSize,
    resetToFirstPage,
    totalPages,
    captions,
    offset,
  } = useURLBoundPagination({
    pageData: pageInfo,
    defaultQueryParams: defaultManualLaunchesQueryParams,
    namespace: MANUAL_LAUNCHES_NAMESPACE,
    shouldSaveUserPreferences: true,
    baseUrl: `/organizations/${organizationSlug}/projects/${projectSlug}/manualLaunches`,
  });

  const handleFilterIconClick = useCallback(() => {
    setIsFilterSidePanelVisible(true);
  }, []);

  const handleCloseFilterSidePanel = useCallback(() => {
    setIsFilterSidePanelVisible(false);
  }, []);

  const handleApplyFilters = useCallback(
    (payload: ManualLaunchesFilterPayload) => {
      trackEvent(
        MANUAL_LAUNCHES_PAGE_EVENTS.clickApplyLaunchesFilter(
          isImportantLaunchesEnabled ? payload.importance : undefined,
        ),
      );
      dispatch(
        updatePagePropertiesAction({
          ...buildURLQueryFromFilters(payload),
          offset: 0,
        }),
      );
    },
    [dispatch, trackEvent, isImportantLaunchesEnabled],
  );

  const handleClearAllFiltersFromToolbar = useCallback(() => {
    dispatch(
      updatePagePropertiesAction({
        ...buildURLQueryFromFilters(EMPTY_FILTER),
        offset: 0,
      }),
    );
  }, [dispatch]);

  const handleRefresh = useCallback(() => {
    const { filterCompositeAttribute, retentionPolicy } =
      buildManualLaunchesBackendFilterParams(appliedFilters);
    const { statuses, startTime, testPlan } = appliedFilters;

    dispatch(
      getManualLaunchesAction({
        offset,
        limit: pageSize,
        searchQuery: appliedSearchQuery || undefined,
        filterStatuses: statuses,
        filterCompletion: location?.query?.[MANUAL_LAUNCHES_FILTER_URL_KEYS.COMPLETION] || undefined,
        filterRetentionPolicy: retentionPolicy,
        filterStartTimeFrom: startTime?.startDate ? startTime.startDate.getTime() : undefined,
        filterEndTimeTo: startTime?.endDate ? startTime.endDate.getTime() : undefined,
        filterTestPlan: testPlan ? String(testPlan.id) : undefined,
        filterCompositeAttribute,
      }),
    );
  }, [dispatch, offset, pageSize, appliedSearchQuery, appliedFilters, location?.query]);

  // The list is sorted newest first: after Create Launch show page 1, where the new launch is.
  // On another page only the URL changes; the route reloads the list.
  const handleLaunchCreated = useCallback(() => {
    if (activePage === DEFAULT_CURRENT_PAGE) {
      handleRefresh();
    } else {
      resetToFirstPage();
    }
  }, [activePage, handleRefresh, resetToFirstPage]);

  const { openModal: openCreateLaunchModal } = useCreateManualLaunchModal(handleLaunchCreated);
  const handleOpenCreateLaunchModal = useCallback(
    () => openCreateLaunchModal(),
    [openCreateLaunchModal],
  );

  const hasListToolbar = Boolean(
    !isEmpty(content) || appliedSearchQuery || searchValue || isLoading || hasActiveFilters,
  );

  const createLaunchButton = canCreateManualLaunch ? (
    <Button
      variant="ghost"
      data-automation-id="createManualLaunchButton"
      onClick={handleOpenCreateLaunchModal}
    >
      {formatMessage(createManualLaunchMessages.createLaunch)}
    </Button>
  ) : null;

  const projectLink = { type: PROJECT_DASHBOARD_PAGE, payload: { organizationSlug, projectSlug } };
  const breadcrumbDescriptors = [
    { id: 'project', title: <PreservedText>{projectName}</PreservedText>, link: projectLink },
  ];

  return (
    <SettingsLayout>
      <ScrollWrapper resetRequired>
        <PageHeaderWithBreadcrumbsAndActions
          title={formatMessage(messages.manualLaunchesTitle)}
          titleAddon={<BetaBadge />}
          breadcrumbDescriptors={breadcrumbDescriptors}
          {...(hasListToolbar && {
            actions: (
              <div className={cx('header-actions')}>
                <SearchField
                  isLoading={isSearchLoading}
                  searchValue={searchValue}
                  placeholder={formatMessage(messages.searchPlaceholder)}
                  setSearchValue={setSearchValue}
                  onFilterChange={handleFilterChange}
                />
                <div className={cx('filter-control', { active: hasActiveFilters })}>
                  <button
                    type="button"
                    className={cx('filter-icon')}
                    aria-label={formatMessage(filterSidePanelMessages.filterButton)}
                    onClick={handleFilterIconClick}
                  >
                    {hasActiveFilters ? (
                      <>
                        <FilterFilledIcon />
                        <span className={cx('filter-count')}>{activeFiltersCount}</span>
                      </>
                    ) : (
                      <FilterOutlineIcon />
                    )}
                  </button>
                  {hasActiveFilters && (
                    <>
                      <span className={cx('filter-control-divider')} aria-hidden />
                      <button
                        type="button"
                        className={cx('filter-clear-button')}
                        aria-label={formatMessage(filterSidePanelMessages.clearAllFiltersAriaLabel)}
                        onClick={handleClearAllFiltersFromToolbar}
                      >
                        <ClearIcon />
                      </button>
                    </>
                  )}
                </div>
                <Button
                  variant="text"
                  data-automation-id="refreshPageButton"
                  icon={<RefreshIcon />}
                  disabled={isLoading}
                  onClick={handleRefresh}
                >
                  {formatMessage(commonMessages.refreshPage)}
                </Button>
                {createLaunchButton}
              </div>
            ),
          })}
          {...(!hasListToolbar && { actions: createLaunchButton })}
        />
        <div className={cx('content-wrapper')}>
          <ManualLaunchesPageContent
            fullLaunches={content}
            isLoading={isLoading}
            onRefresh={handleRefresh}
            hasActiveSearchOrFilters={hasActiveFilters || Boolean(appliedSearchQuery)}
            onCreateLaunch={canCreateManualLaunch ? handleOpenCreateLaunchModal : undefined}
          />
        </div>
        {Boolean(pageInfo?.totalElements) && (
          <div className={cx('pagination')}>
            <Pagination
              pageSize={pageSize}
              activePage={activePage}
              totalItems={pageInfo?.totalElements || 0}
              totalPages={totalPages}
              pageSizeOptions={ITEMS_PER_PAGE_OPTIONS}
              captions={captions}
              changePage={setPageNumber}
              changePageSize={setPageSize}
            />
          </div>
        )}
      </ScrollWrapper>
      <ManualLaunchesFilterSidePanel
        isVisible={isFilterSidePanelVisible}
        onClose={handleCloseFilterSidePanel}
        appliedFilters={appliedFilters}
        onApply={handleApplyFilters}
      />
    </SettingsLayout>
  );
};

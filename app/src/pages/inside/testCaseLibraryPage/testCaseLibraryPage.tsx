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

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useIntl } from 'react-intl';
import { useTracking } from 'react-tracking';
import Parser from 'html-react-parser';
import { isEmpty } from 'es-toolkit/compat';
import { Breadcrumbs, BubblesLoader, Button, FilterOutlineIcon, FilterFilledIcon } from '@reportportal/ui-kit';

import {
  FILTER_FIELD,
  TEST_CASE_LIBRARY_EVENTS,
  type FilterFieldType,
} from 'analyticsEvents/testCaseLibraryPageEvents';
import { useBreadCrumbsTree } from 'common/hooks';
import { PAGE_VIEW_CONTENT_TYPE } from 'components/main/analytics/events/common/ga4Utils';
import { createClassnames, debounce } from 'common/utils';
import { ProjectDetails } from 'pages/organization/constants';
import { NavLink } from 'components/main/navLink';
import { PreservedText } from 'components/preservedText';
import { SettingsLayout } from 'layouts/settingsLayout';
import ImportIcon from 'common/img/import-thin-inline.svg';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { SEARCH_DELAY } from 'common/constants/delayTime';
import { projectNameSelector } from 'controllers/project';
import {
  PROJECT_DASHBOARD_PAGE,
  urlOrganizationAndProjectSelector,
  locationSelector,
  updatePagePropertiesAction,
} from 'controllers/pages';
import {
  areFoldersFetchedSelector,
  areFoldersLoadingSelector,
  foldersSelector,
  isLoadingFilteredFoldersSelector,
} from 'controllers/testCase';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { SearchField } from 'components/fields/searchField';
import { BetaBadge } from 'pages/inside/common/betaBadge';
import { ScrollWrapper } from 'components/main/scrollWrapper';
import { TestCasePageDefaultValues } from 'pages/inside/common/testCaseList/constants';
import {
  FilterSidePanel,
  type FilterApplyPayload,
} from 'pages/inside/common/testCaseList/filterSidePanel';
import {
  toBackendPriority,
  parsePrioritiesFromQuery,
  parseTagsFromQuery,
  parseRequirementsFromQuery,
  serializeRequirements,
} from 'pages/inside/common/testCaseList/filterSidePanel/utils';
import {
  parseSearchConditionsFromQuery,
  serializeSearchConditions,
} from 'pages/inside/common/testCaseList/filterSidePanel/searchConditions/utils';
import { messages as testCaseListMessages } from 'pages/inside/common/testCaseList/messages';

import { TestCaseFolders } from './testCaseFolders';
import { MainPageEmptyState } from './emptyState/mainPage';
import { commonMessages } from './commonMessages';
import { useCreateTestCaseModal } from './createTestCaseModal';
import { useImportTestCaseModal } from './importTestCaseModal';

import styles from './testCaseLibraryPage.scss';

const cx = createClassnames(styles);

export const TestCaseLibraryPage = () => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const breadcrumbsTree = useBreadCrumbsTree();
  const { trackEvent } = useTracking();
  const searchSessionTrackedRef = useRef(false);
  const projectName = useSelector(projectNameSelector);
  const folders = useSelector(foldersSelector);
  const areFoldersLoading = useSelector(areFoldersLoadingSelector);
  const areFoldersFetched = useSelector(areFoldersFetchedSelector);
  const location = useSelector(locationSelector);
  const { organizationSlug, projectSlug } = useSelector(
    urlOrganizationAndProjectSelector,
  ) as ProjectDetails;
  const { openModal: openCreateTestCaseModal } = useCreateTestCaseModal();
  const { openModal: openImportFolderModal } = useImportTestCaseModal();

  const isLoadingFilteredFolders = useSelector(isLoadingFilteredFoldersSelector);
  const [searchValue, setSearchValue] = useState(location?.query?.testCasesSearchParams || '');
  const [isFilterSidePanelVisible, setIsFilterSidePanelVisible] = useState(false);
  const [selectedPriorities, setSelectedPriorities] = useState<string[]>(
    () => parsePrioritiesFromQuery(location?.query?.filterPriorities),
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(
    () => parseTagsFromQuery(location?.query?.filterTags),
  );
  const [selectedRequirements, setSelectedRequirements] = useState<string[]>(() =>
    parseRequirementsFromQuery(location?.query?.filterRequirements),
  );

  useEffect(() => {
    setSelectedPriorities(parsePrioritiesFromQuery(location?.query?.filterPriorities));
    setSelectedTags(parseTagsFromQuery(location?.query?.filterTags));
    setSelectedRequirements(parseRequirementsFromQuery(location?.query?.filterRequirements));
  }, [
    location?.query?.filterPriorities,
    location?.query?.filterTags,
    location?.query?.filterRequirements,
  ]);

  const selectedSearchConditions = useMemo(
    () => parseSearchConditionsFromQuery(location?.query?.filterSearch),
    [location?.query?.filterSearch],
  );

  const { canManageTestCases } = useUserPermissions();
  const projectLink = { type: PROJECT_DASHBOARD_PAGE, payload: { organizationSlug, projectSlug } };
  const hasFolders = !isEmpty(folders);
  const hasTrackedViewRef = useRef(false);

  useEffect(() => {
    if (hasTrackedViewRef.current || areFoldersLoading || !areFoldersFetched) {
      return;
    }
    hasTrackedViewRef.current = true;
    trackEvent(
      TEST_CASE_LIBRARY_EVENTS.viewTestCaseLibraryPage(
        hasFolders ? PAGE_VIEW_CONTENT_TYPE.POPULATED : PAGE_VIEW_CONTENT_TYPE.EMPTY,
      ),
    );
  }, [areFoldersLoading, areFoldersFetched, hasFolders, trackEvent]);
  const isSearchLoading =
    searchValue !== (location?.query?.testCasesSearchParams || '') || isLoadingFilteredFolders;

  const activeFiltersCount =
    (isEmpty(selectedPriorities) ? 0 : 1) +
    (isEmpty(selectedTags) ? 0 : 1) +
    (isEmpty(selectedRequirements) ? 0 : 1) +
    (isEmpty(selectedSearchConditions) ? 0 : 1);
  const hasActiveFilters = activeFiltersCount > 0;

  const handleFilterChange = useCallback(
    // eslint-disable-next-line react-hooks/use-memo
    debounce((value: string) => {
      if (value && !searchSessionTrackedRef.current) {
        trackEvent(TEST_CASE_LIBRARY_EVENTS.CLICK_SEARCH_TEST_CASES);
        searchSessionTrackedRef.current = true;
      }
      if (!value) {
        searchSessionTrackedRef.current = false;
      }
      dispatch(
        updatePagePropertiesAction({
          testCasesSearchParams: value,
          ...TestCasePageDefaultValues,
        }),
      );
    }, SEARCH_DELAY),
    [dispatch, trackEvent],
  );

  const handleCloseFilterSidePanel = () => {
    setIsFilterSidePanelVisible(false);
  };

  const handleFilterIconClick = () => {
    setIsFilterSidePanelVisible(true);
  };

  const handleApplyFilters = ({
    priorities,
    tags,
    requirements,
    searchConditions = [],
  }: FilterApplyPayload) => {
    const hasPriorities = !isEmpty(priorities);
    const hasTags = !isEmpty(tags);
    const filterPriorities = hasPriorities ? toBackendPriority(priorities) : undefined;
    const filterTags = hasTags ? tags.join(',') : undefined;
    let filterType: FilterFieldType | undefined;

    if (hasPriorities || hasTags) {
      filterType = FILTER_FIELD.TAG;

      if (hasPriorities && hasTags) {
        filterType = FILTER_FIELD.PRIORITY_AND_TAG;
      } else if (hasPriorities) {
        filterType = FILTER_FIELD.PRIORITY;
      }
    }

    trackEvent(TEST_CASE_LIBRARY_EVENTS.applyFilterTestCases(filterType));

    dispatch(
      updatePagePropertiesAction({
        filterPriorities,
        filterTags,
        filterRequirements: serializeRequirements(requirements),
        filterSearch: serializeSearchConditions(searchConditions),
        ...TestCasePageDefaultValues,
      }),
    );
  };

  const breadcrumbDescriptors = [
    { id: 'project', title: <PreservedText>{projectName}</PreservedText>, link: projectLink },
  ];

  const hasActiveSearchOrFilters =
    !!location?.query?.testCasesSearchParams ||
    !!location?.query?.filterPriorities ||
    !!location?.query?.filterTags ||
    !!location?.query?.filterRequirements ||
    selectedSearchConditions.length > 0;

  const showEmptyState = !areFoldersLoading && !hasFolders && !hasActiveSearchOrFilters;

  const renderContent = () => {
    if (areFoldersLoading) {
      return <BubblesLoader />;
    }

    if (hasFolders || hasActiveSearchOrFilters) {
      return <TestCaseFolders />;
    }

    return (
      <ScrollWrapper hideTracksWhenNotNeeded>
        <MainPageEmptyState />
      </ScrollWrapper>
    );
  };

  return (
    <SettingsLayout fitContent>
      <div className={cx('test-case-library-page')}>
          <div className={cx('test-case-library-page__header')}>
            <div className={cx('test-case-library-page__breadcrumb')}>
              <Breadcrumbs
                descriptors={breadcrumbDescriptors}
                tree={breadcrumbsTree}
                LinkComponent={NavLink}
              />
            </div>
            <div className={cx('test-case-library-page__title-group')}>
              <div className={cx('test-case-library-page__title')}>
                {formatMessage(commonMessages.testCaseLibraryHeader)}
              </div>
              <BetaBadge />
            </div>
            <div className={cx('test-case-library-page__right-section')}>
              <div className={cx('test-case-library-page__actions')}>
                <SearchField
                  isLoading={areFoldersLoading || isSearchLoading}
                  searchValue={searchValue}
                  placeholder={formatMessage(testCaseListMessages.searchPlaceholder)}
                  setSearchValue={setSearchValue}
                  onFilterChange={handleFilterChange}
                />
                <button
                  type="button"
                  className={cx('test-case-library-page__filter-icon', { active: hasActiveFilters })}
                  aria-label={formatMessage(testCaseListMessages.filterButton)}
                  onClick={handleFilterIconClick}
                >
                  {hasActiveFilters ? (
                    <>
                      <FilterFilledIcon />
                      <span className={cx('test-case-library-page__filter-count')}>{activeFiltersCount}</span>
                    </>
                  ) : (
                    <FilterOutlineIcon />
                  )}
                </button>
              </div>
              {hasFolders && (
                <div className={cx('test-case-library-page__actions', 'test-case-library-page__actions--buttons')}>
                  {canManageTestCases && (
                    <>
                      <Button
                        variant="text"
                        icon={Parser(ImportIcon)}
                        data-automation-id="importTestCase"
                        adjustWidthOn="content"
                        onClick={() => {
                          trackEvent(TEST_CASE_LIBRARY_EVENTS.CLICK_IMPORT_TEST_CASES);
                          openImportFolderModal();
                        }}
                      >
                        {formatMessage(COMMON_LOCALE_KEYS.IMPORT)}
                      </Button>
                      <Button
                        variant="ghost"
                        data-automation-id="createTestCase"
                        onClick={() => {
                          trackEvent(TEST_CASE_LIBRARY_EVENTS.CLICK_CREATE_TEST_CASE);
                          openCreateTestCaseModal();
                        }}
                      >
                        {formatMessage(commonMessages.createTestCase)}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
          <div
            className={cx('test-case-library-page__content', {
              'test-case-library-page__content--no-padding': hasFolders || hasActiveSearchOrFilters,
              'test-case-library-page__content--empty': showEmptyState,
            })}
          >
            {renderContent()}
          </div>
          <FilterSidePanel
            isVisible={isFilterSidePanelVisible}
            onClose={handleCloseFilterSidePanel}
            selectedPriorities={selectedPriorities}
            selectedTags={selectedTags}
            selectedRequirements={selectedRequirements}
            showRequirements
            selectedSearchConditions={selectedSearchConditions}
            showSearchConditions
            onPrioritiesChange={setSelectedPriorities}
            onTagsChange={setSelectedTags}
            onApply={handleApplyFilters}
          />
        </div>
    </SettingsLayout>
  );
};

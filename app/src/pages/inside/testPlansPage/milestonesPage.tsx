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

import { useIntl } from 'react-intl';
import { isNotNil } from 'es-toolkit';
import { isEmpty } from 'es-toolkit/compat';
import { useSelector, useDispatch } from 'react-redux';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTracking } from 'react-tracking';
import { Button, RefreshIcon } from '@reportportal/ui-kit';

import { MILESTONES_PAGE_EVENTS } from 'analyticsEvents/milestonesPageEvents';
import { PAGE_VIEW_CONTENT_TYPE } from 'components/main/analytics/events/common/ga4Utils';
import { createClassnames, debounce } from 'common/utils';
import { SEARCH_DELAY } from 'common/constants/delayTime';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import NoResultsIcon from 'common/img/newIcons/no-results-icon-inline.svg';
import { SearchField } from 'components/fields/searchField';
import { EmptyPageState } from 'pages/common';
import { messages as testCaseListMessages } from 'pages/inside/common/testCaseList/messages';

import { SettingsLayout } from 'layouts/settingsLayout';
import { ScrollWrapper } from 'components/main/scrollWrapper';
import { PreservedText } from 'components/preservedText';
import { ProjectDetails } from 'pages/organization/constants';
import { projectNameSelector } from 'controllers/project';
import {
  PROJECT_DASHBOARD_PAGE,
  updatePagePropertiesAction,
  urlOrganizationAndProjectSelector,
} from 'controllers/pages';
import {
  getMilestonesAction,
  milestonesSelector,
  milestonesLoadingSelector,
  milestonesSearchQuerySelector,
  defaultMilestoneQueryParams,
  MILESTONES_SEARCH_QUERY_KEY,
  TmsMilestoneRS,
  MilestoneStatus,
} from 'controllers/milestone';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { useQueryParams } from 'common/hooks';
import { isAuthorizedSelector } from 'controllers/auth';

import {
  EmptyMilestones,
  MilestonesTable,
  useChangeMilestoneStatusModal,
  useCreateMilestoneModal,
  useDeleteMilestoneModal,
  useDuplicateMilestoneModal,
  useEditMilestoneModal,
} from './milestones';
import { BetaBadge } from '../common/betaBadge';
import { PageHeaderWithBreadcrumbsAndActions } from '../common/pageHeaderWithBreadcrumbsAndActions';
import { commonMessages } from './commonMessages';
import { useInitialMilestonesFetch } from './useInitialMilestonesFetch';
import { isMilestoneExpandedByDefault } from './milestones/milestonesTable/milestoneUtils';

import styles from './milestonesPage.scss';

const cx = createClassnames(styles);

export const MilestonesPage = () => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const { trackEvent } = useTracking();
  const { openModal: openMilestoneModal } = useCreateMilestoneModal();
  const { openModal: openEditMilestoneModal } = useEditMilestoneModal();
  const { openModal: openDuplicateMilestoneModal } = useDuplicateMilestoneModal();
  const { openModal: openChangeMilestoneStatusModal } = useChangeMilestoneStatusModal();
  const { openModal: openDeleteMilestoneModal } = useDeleteMilestoneModal();
  const projectName = useSelector(projectNameSelector);
  const { canManageTestPlans } = useUserPermissions();
  const { organizationSlug, projectSlug } = useSelector(
    urlOrganizationAndProjectSelector,
  ) as ProjectDetails;
  const milestones = useSelector(milestonesSelector);
  const milestonesLoading = useSelector(milestonesLoadingSelector);
  const isAuthorized = useSelector(isAuthorizedSelector);
  const projectLink = { type: PROJECT_DASHBOARD_PAGE, payload: { organizationSlug, projectSlug } };
  const breadcrumbDescriptors = [
    { id: 'project', title: <PreservedText>{projectName}</PreservedText>, link: projectLink },
  ];
  const { offset, limit } = useQueryParams(defaultMilestoneQueryParams);
  const queryParams = useMemo(() => ({ offset, limit }), [offset, limit]);
  // the same trimmed query the saga searches with
  const appliedSearchQuery = useSelector(milestonesSearchQuerySelector);
  const [searchValue, setSearchValue] = useState(appliedSearchQuery);

  // Cancels the pending URL update, so a search typed just before leaving the page (e.g. a click
  // on a Test Plan) or before Back / Forward is not written into the URL afterwards.
  const cancelPendingSearchRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    cancelPendingSearchRef.current?.();
    cancelPendingSearchRef.current = null;
  }, [appliedSearchQuery]);

  useEffect(() => {
    setSearchValue(appliedSearchQuery);
  }, [appliedSearchQuery]);

  // Kept here, outside the list: the cards are unmounted while the list reloads, and the state
  // they had before a search is restored when the search is cleared.
  const [milestoneExpandedState, setMilestoneExpandedState] = useState<
    ReadonlyMap<number, boolean>
  >(() => new Map());

  const handleMilestoneExpandedChange = useCallback((milestoneId: number, isExpanded: boolean) => {
    setMilestoneExpandedState((state) => new Map(state).set(milestoneId, isExpanded));
  }, []);

  // The default state of an untouched card depends on its status, which may change during the
  // search (e.g. Complete from the card), so the state shown before the search is saved.
  const saveExpandedStateBeforeSearch = useCallback(() => {
    setMilestoneExpandedState((state) => {
      const next = new Map(state);

      milestones?.forEach((item) => {
        if (!next.has(item.id)) {
          next.set(item.id, isMilestoneExpandedByDefault(item));
        }
      });

      return next;
    });
  }, [milestones]);

  // The search goes to the URL; the route thunk refetches, and the saga adds the server filter.
  const debouncedUpdateSearch = useMemo(
    () =>
      debounce((value: string) => {
        const trimmed = value.trim();

        if (trimmed && !appliedSearchQuery) {
          saveExpandedStateBeforeSearch();
        }

        dispatch(
          updatePagePropertiesAction({
            [MILESTONES_SEARCH_QUERY_KEY]: trimmed,
            ...(trimmed !== appliedSearchQuery && { offset: 0 }),
          }),
        );
      }, SEARCH_DELAY),
    [dispatch, appliedSearchQuery, saveExpandedStateBeforeSearch],
  );

  const handleFilterChange = useCallback(
    (value: string) => {
      cancelPendingSearchRef.current?.();
      cancelPendingSearchRef.current = debouncedUpdateSearch(value);
    },
    [debouncedUpdateSearch],
  );

  useEffect(() => () => cancelPendingSearchRef.current?.(), []);

  const isSearchLoading = searchValue.trim() !== appliedSearchQuery || milestonesLoading;

  useInitialMilestonesFetch(queryParams);

  const hasTrackedViewRef = useRef(false);

  useEffect(() => {
    if (hasTrackedViewRef.current || milestonesLoading || !isNotNil(milestones)) {
      return;
    }
    hasTrackedViewRef.current = true;
    trackEvent(
      MILESTONES_PAGE_EVENTS.viewMilestonesPage(
        isEmpty(milestones) ? PAGE_VIEW_CONTENT_TYPE.EMPTY : PAGE_VIEW_CONTENT_TYPE.POPULATED,
      ),
    );
  }, [milestones, milestonesLoading, trackEvent]);

  const handleCreateMilestone = () => {
    trackEvent(MILESTONES_PAGE_EVENTS.CLICK_CREATE_MILESTONE);
    openMilestoneModal();
  };

  const renderContent = () => {
    if ((isNotNil(milestones) && !isEmpty(milestones)) || milestonesLoading) {
      return (
        <MilestonesTable
          milestones={milestones ?? []}
          isLoading={milestonesLoading}
          onEditMilestone={canManageTestPlans ? openEditMilestoneModal : undefined}
          onDuplicateMilestone={canManageTestPlans ? openDuplicateMilestoneModal : undefined}
          onDeleteMilestone={canManageTestPlans ? openDeleteMilestoneModal : undefined}
          onChangeMilestoneStatus={
            canManageTestPlans
              ? (milestone: TmsMilestoneRS, targetStatus: MilestoneStatus) =>
                  openChangeMilestoneStatusModal({ milestone, targetStatus })
              : undefined
          }
          searchQuery={appliedSearchQuery}
          milestoneExpandedState={milestoneExpandedState}
          onMilestoneExpandedChange={handleMilestoneExpandedChange}
        />
      );
    }

    if (appliedSearchQuery) {
      return (
        <div className={cx('milestones-page__no-results')}>
          <EmptyPageState
            emptyIcon={NoResultsIcon}
            label={formatMessage(COMMON_LOCALE_KEYS.NO_RESULTS)}
            description={formatMessage(testCaseListMessages.noResultsDescription)}
          />
        </div>
      );
    }

    return (
      <EmptyMilestones onCreateMilestone={canManageTestPlans ? handleCreateMilestone : undefined} />
    );
  };

  const loading = milestonesLoading;

  return (
    <SettingsLayout>
      <ScrollWrapper resetRequired>
        <PageHeaderWithBreadcrumbsAndActions
          title={formatMessage(commonMessages.pageTitle)}
          titleAddon={<BetaBadge />}
          breadcrumbDescriptors={breadcrumbDescriptors}
          actions={
            <div className={cx('milestones-page__header-actions')}>
              {(appliedSearchQuery || searchValue || milestonesLoading || !isEmpty(milestones)) && (
                <SearchField
                  className={cx('milestones-page__search')}
                  isLoading={isSearchLoading}
                  searchValue={searchValue}
                  placeholder={formatMessage(commonMessages.searchPlaceholder)}
                  setSearchValue={setSearchValue}
                  onFilterChange={handleFilterChange}
                />
              )}
              <Button
                variant="text"
                data-automation-id="refreshPageButton"
                icon={<RefreshIcon />}
                disabled={loading || !isAuthorized}
                onClick={() => isAuthorized && dispatch(getMilestonesAction(queryParams))}
              >
                {formatMessage(commonMessages.refreshPage)}
              </Button>
              {canManageTestPlans && (
                <Button
                  variant="ghost"
                  data-automation-id="createMilestoneButton"
                  onClick={handleCreateMilestone}
                >
                  {formatMessage(commonMessages.createMilestone)}
                </Button>
              )}
            </div>
          }
        />
        {renderContent()}
      </ScrollWrapper>
    </SettingsLayout>
  );
};

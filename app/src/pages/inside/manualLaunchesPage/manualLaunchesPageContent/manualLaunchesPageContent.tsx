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

import { isEmpty } from 'es-toolkit/compat';
import { BubblesLoader } from '@reportportal/ui-kit';
import { VoidFn } from '@reportportal/ui-kit/common';

import { useIntl } from 'react-intl';

import { createClassnames } from 'common/utils';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import NoResultsIcon from 'common/img/newIcons/no-results-icon-inline.svg';
import { EmptyPageState } from 'pages/common';
import { messages as testCaseListMessages } from 'pages/inside/common/testCaseList/messages';

import { ManualLaunchesEmptyState } from '../emptyState/manualLaunchesEmptyState';
import { ManualLaunchesList } from '../manualLaunchesList';
import { Launch } from '../types';
import { messages } from '../messages';

import styles from '../manualLaunchesPage.scss';

const cx = createClassnames(styles);

export interface ManualLaunchesPageContentProps {
  isLoading: boolean;
  fullLaunches?: Launch[];
  onRefresh?: VoidFn;
  hasActiveSearchOrFilters?: boolean;
  onCreateLaunch?: VoidFn;
  isLoadFailed?: boolean;
}

export const ManualLaunchesPageContent = ({
  isLoading,
  fullLaunches = [],
  onRefresh,
  hasActiveSearchOrFilters = false,
  onCreateLaunch,
  isLoadFailed = false,
}: ManualLaunchesPageContentProps) => {
  const { formatMessage } = useIntl();
  const hasData = !isEmpty(fullLaunches);

  if (isLoading && !hasData) {
    return (
      <div className={cx('loading')}>
        <BubblesLoader />
      </div>
    );
  }

  if (!hasData) {
    if (isLoadFailed) {
      return (
        <div className={cx('no-results')}>
          <EmptyPageState
            emptyIcon={NoResultsIcon}
            label={formatMessage(messages.launchesLoadFailed)}
            hasPermission={Boolean(onRefresh)}
            buttonTitle={formatMessage(messages.retry)}
            onClick={onRefresh}
          />
        </div>
      );
    }

    if (hasActiveSearchOrFilters) {
      return (
        <div className={cx('no-results')}>
          <EmptyPageState
            emptyIcon={NoResultsIcon}
            label={formatMessage(COMMON_LOCALE_KEYS.NO_RESULTS)}
            description={formatMessage(testCaseListMessages.noResultsDescription)}
          />
        </div>
      );
    }

    return <ManualLaunchesEmptyState onCreateLaunch={onCreateLaunch} />;
  }

  return <ManualLaunchesList fullLaunches={fullLaunches} onRefresh={onRefresh} />;
};

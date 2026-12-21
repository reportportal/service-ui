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

import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { useIntl, FormattedMessage } from 'react-intl';
import { useSelector } from 'react-redux';
import { BubblesLoader, Button } from '@reportportal/ui-kit';
import { ScrollWrapper } from 'components/main/scrollWrapper';
import { WIDGETS_EVENTS } from 'analyticsEvents/dashboardsPageEvents';
import { activeDashboardIdSelector } from 'controllers/pages';
import { ENTITY_START_TIME } from 'components/filterEntities/constants';
import { StepGrid } from 'pages/inside/stepPage/stepGrid';
import { WidgetStateMessage } from 'pages/inside/dashboardItemPage/widgetsGrid/widget/widgetStateMessage';
import { widgetDocsReferences } from 'common/utils/referenceDictionary';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import styles from './testCaseSearchContent.scss';
import { messages } from '../messages';

const MAXIMUM_ITEMS = 20;

const cx = classNames.bind(styles);
export const TestCaseSearchContent = ({
  isEmptyState,
  data,
  listView,
  isTableLoading,
  sortingDirection,
  onChangeSorting,
  onLoadMore,
  onLoadMoreMessageDocumentationClick,
  isLoadingMore,
  error,
}) => {
  const { formatMessage } = useIntl();
  const dashboardId = useSelector(activeDashboardIdSelector);
  const targetEvents = {
    CLICK_ITEM_NAME: WIDGETS_EVENTS.clickOnSearchedItemName(dashboardId),
    onClickIssueTicketEvent: WIDGETS_EVENTS.clickOnIssueTicket(dashboardId),
    clickOnExpandAccordion: WIDGETS_EVENTS.clickOnExpandDescription(dashboardId),
  };
  const isLoadMoreDisabled = data.length >= MAXIMUM_ITEMS;
  const isLoadMoreButtonVisible = !isTableLoading && onLoadMore;

  if (isEmptyState) {
    return (
      <div className={cx('empty-state')}>
        <WidgetStateMessage
          title={formatMessage(messages.letsSearch)}
          description={formatMessage(messages.provideParameters)}
        />
      </div>
    );
  }

  if (!isTableLoading && !error && !data.length) {
    return (
      <div className={cx('empty-state')}>
        <WidgetStateMessage
          title={formatMessage(COMMON_LOCALE_KEYS.NO_RESULTS)}
          description={formatMessage(messages.noResultsDescription)}
        />
      </div>
    );
  }

  return (
    <div className={cx('results')}>
      <ScrollWrapper hideTracksWhenNotNeeded>
        <div className={cx('results-content')}>
          <StepGrid
            data={data}
            listView={listView}
            isTestSearchView
            onChangeSorting={onChangeSorting}
            sortingDirection={sortingDirection}
            sortingColumn={ENTITY_START_TIME}
            loading={isTableLoading}
            events={targetEvents}
            errorMessage={error ? formatMessage(messages.errorLoadingData) : null}
          />
          {(isLoadMoreButtonVisible || (onLoadMore && isLoadMoreDisabled)) && (
            <div className={cx('load-more-block')}>
              {isLoadMoreButtonVisible &&
                (isLoadingMore ? (
                  <div className={cx('loader')}>
                    <BubblesLoader />
                  </div>
                ) : (
                  <Button variant="ghost" onClick={onLoadMore} disabled={isLoadMoreDisabled}>
                    {formatMessage(messages.loadMore)}
                  </Button>
                ))}
              {onLoadMore && isLoadMoreDisabled && (
                <span className={cx('max-items-info')}>
                  <FormattedMessage
                    {...messages.maximumItems}
                    values={{
                      a: (chunks) => (
                        <a
                          className={cx('documentation-link')}
                          href={widgetDocsReferences.testExecutionsBaseTCS}
                          onClick={onLoadMoreMessageDocumentationClick}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {chunks}
                        </a>
                      ),
                    }}
                  />
                </span>
              )}
            </div>
          )}
        </div>
      </ScrollWrapper>
    </div>
  );
};

TestCaseSearchContent.propTypes = {
  isEmptyState: PropTypes.bool,
  data: PropTypes.array,
  listView: PropTypes.bool,
  isTableLoading: PropTypes.bool,
  sortingDirection: PropTypes.string,
  onChangeSorting: PropTypes.func,
  onLoadMore: PropTypes.func,
  onLoadMoreMessageDocumentationClick: PropTypes.func,
  isLoadingMore: PropTypes.bool,
  error: PropTypes.object,
};

/*
 * Copyright 2019 EPAM Systems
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

import { Fragment, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useIntl, defineMessages } from 'react-intl';
import classNames from 'classnames/bind';
import { useSelector } from 'react-redux';
import {
  COLOR_CHART_HEALTH_BURGUNDY,
  COLOR_CHART_HEALTH_CHERRY,
  COLOR_CHART_HEALTH_DEEP_RED,
  COLOR_CHART_HEALTH_DULL_RED,
  COLOR_CHART_HEALTH_DULL_GREEN,
  COLOR_CHART_PASSED,
} from 'common/constants/colors';
import { formatAttribute } from 'common/utils/attributeUtils';
import { PASSED, FAILED, SKIPPED, INTERRUPTED } from 'common/constants/testStatuses';
import {
  statisticsLinkSelector,
  TEST_ITEMS_TYPE_LIST,
  DEFAULT_LAUNCHES_LIMIT,
} from 'controllers/testItem';
import { TEST_ITEM_PAGE, urlOrganizationAndProjectSelector } from 'controllers/pages';
import { ScrollWrapper } from 'components/main/scrollWrapper';
import { messages as commonMessages } from 'components/widgets/common/messages';
import { WidgetStateMessage } from 'pages/inside/dashboardItemPage/widgetsGrid/widget/widgetStateMessage';
import {
  getNewActiveAttributes,
  getBreadcrumbs,
  getNewActiveBreadcrumbs,
} from 'components/widgets/multiLevelWidgets/common/utils';
import { LAUNCH_OWNER_LEVEL_KEY } from 'common/constants/launchOwnerLevel';
import { MAX_PASSING_RATE_VALUE } from './constants';
import { ComponentHealthCheckLegend } from './legend/componentHealthCheckLegend';
import { GroupsSection } from './groupsSection';
import styles from './componentHealthCheck.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  failedGroupsTitle: {
    id: 'ComponentHealthCheck.failedGroupsTitle',
    defaultMessage: 'Failed',
  },
  passedGroupsTitle: {
    id: 'ComponentHealthCheck.passedGroupsTitle',
    defaultMessage: 'Passed',
  },
});

const INITIAL_DRILL_DOWN = {
  activeBreadcrumbs: null,
  activeBreadcrumbId: 0,
  activeAttributes: [],
};

const getGroupItems = (result, passingRate) => {
  if (!result) {
    return null;
  }

  const failedGroupItems = [];
  const passedGroupItems = [];

  result.forEach((item) => {
    if (item.passingRate < passingRate) {
      failedGroupItems.push(item);
    } else {
      passedGroupItems.push(item);
    }
  });

  return {
    failedGroupItems,
    passedGroupItems,
  };
};

const getColor = (value, passingRate) => {
  const intervalPiece = passingRate / 4;

  if (value === MAX_PASSING_RATE_VALUE) {
    return COLOR_CHART_PASSED;
  } else if (value >= passingRate) {
    return COLOR_CHART_HEALTH_DULL_GREEN;
  } else if (value < 4 * intervalPiece && value > 3 * intervalPiece) {
    return COLOR_CHART_HEALTH_DULL_RED;
  } else if (value <= 3 * intervalPiece && value > 2 * intervalPiece) {
    return COLOR_CHART_HEALTH_DEEP_RED;
  } else if (value <= 2 * intervalPiece && value > intervalPiece) {
    return COLOR_CHART_HEALTH_CHERRY;
  }
  return COLOR_CHART_HEALTH_BURGUNDY;
};

const ComponentHealthCheckContent = ({ widget, fetchWidget }) => {
  const { formatMessage } = useIntl();
  const slugs = useSelector(urlOrganizationAndProjectSelector);
  const getStatisticsLink = useSelector(statisticsLinkSelector);
  const [{ activeBreadcrumbs, activeBreadcrumbId, activeAttributes }, setDrillDown] =
    useState(INITIAL_DRILL_DOWN);
  const [isLoading, setIsLoading] = useState(false);

  const { contentParameters } = widget;
  const attributes = contentParameters?.widgetOptions.attributeKeys;
  const passingRate = Number(contentParameters.widgetOptions.minPassingRate);

  const drillDown = (newDrillDown) => {
    setDrillDown(newDrillDown);
    setIsLoading(true);
    fetchWidget({
      attributes: newDrillDown.activeAttributes.map((item) => item.value),
    }).finally(() => {
      setIsLoading(false);
    });
  };

  const onClickBreadcrumbs = (id) => {
    drillDown({
      activeBreadcrumbs: getNewActiveBreadcrumbs(
        id,
        activeBreadcrumbs,
        activeBreadcrumbId,
        attributes,
      ),
      activeBreadcrumbId: id,
      activeAttributes: getNewActiveAttributes(
        activeBreadcrumbs[id].key,
        activeBreadcrumbs[id].additionalProperties.value,
        activeAttributes,
      ),
    });
  };

  const onClickGroupItem = (value, groupPassingRate, color) => {
    const newActiveBreadcrumbId = activeBreadcrumbId + 1;
    const newActiveBreadcrumbs = getNewActiveBreadcrumbs(
      newActiveBreadcrumbId,
      activeBreadcrumbs,
      activeBreadcrumbId,
      attributes,
      { value, passingRate: groupPassingRate, color },
    );

    drillDown({
      activeBreadcrumbs: newActiveBreadcrumbs,
      activeBreadcrumbId: newActiveBreadcrumbId,
      activeAttributes: getNewActiveAttributes(
        newActiveBreadcrumbs[activeBreadcrumbId].key,
        value,
        activeAttributes,
      ),
    });
  };

  const getSpecificTestListLink = (value) => {
    const hasLaunchOwner = attributes?.includes(LAUNCH_OWNER_LEVEL_KEY) ?? false;
    const breadcrumb = getBreadcrumbs(attributes, activeBreadcrumbId)[activeBreadcrumbId];
    const compositeAttributes =
      breadcrumb && getNewActiveAttributes(breadcrumb.key, value, activeAttributes);
    const launchOwner = compositeAttributes?.find(
      (attribute) => attribute.key === LAUNCH_OWNER_LEVEL_KEY,
    )?.value;
    const link = getStatisticsLink({
      statuses: [PASSED, FAILED, SKIPPED, INTERRUPTED].filter(
        (status) => !(contentParameters?.widgetOptions.excludeSkipped && status === SKIPPED),
      ),
      launchesLimit: DEFAULT_LAUNCHES_LIMIT,
      compositeAttribute:
        compositeAttributes
          ?.filter((attribute) => attribute.key !== LAUNCH_OWNER_LEVEL_KEY)
          .map(formatAttribute)
          .join(',') || undefined,
      launchOwner,
      launchOwnerFilter: hasLaunchOwner,
      isLatest: contentParameters.widgetOptions.latest,
    });

    return Object.assign(link, {
      payload: {
        organizationSlug: slugs.organizationSlug,
        projectSlug: slugs.projectSlug,
        filterId: widget.appliedFilters[0].id,
        testItemIds: TEST_ITEMS_TYPE_LIST,
      },
      type: TEST_ITEM_PAGE,
    });
  };

  const colorCalculator = (value) => getColor(value, passingRate);

  const renderState = () => (
    <div className={cx('state-wrapper')}>
      {isLoading ? (
        <WidgetStateMessage isLoading />
      ) : (
        <WidgetStateMessage
          title={formatMessage(commonMessages.noDataTitle)}
          description={formatMessage(commonMessages.noDataDescription)}
        />
      )}
    </div>
  );

  const renderGroups = (groupItems, isClickable) => (
    <Fragment>
      {!!groupItems.failedGroupItems.length && (
        <GroupsSection
          sectionTitle={formatMessage(messages.failedGroupsTitle)}
          itemsCount={groupItems.failedGroupItems.length}
          groups={groupItems.failedGroupItems}
          colorCalculator={colorCalculator}
          onClickGroupItem={onClickGroupItem}
          getSpecificTestListLink={getSpecificTestListLink}
          isClickable={isClickable}
        />
      )}
      {!!groupItems.passedGroupItems.length && (
        <GroupsSection
          sectionTitle={formatMessage(messages.passedGroupsTitle)}
          itemsCount={groupItems.passedGroupItems.length}
          groups={groupItems.passedGroupItems}
          colorCalculator={colorCalculator}
          onClickGroupItem={onClickGroupItem}
          getSpecificTestListLink={getSpecificTestListLink}
          isClickable={isClickable}
        />
      )}
    </Fragment>
  );

  const breadcrumbs = getBreadcrumbs(attributes, activeBreadcrumbId);
  const isClickableGroupItem =
    breadcrumbs.length > 1 &&
    activeBreadcrumbId !== (activeBreadcrumbs && activeBreadcrumbs.length - 1);
  const groupItems = getGroupItems(widget.content.result, passingRate);
  const hasGroups = !!(groupItems?.failedGroupItems.length || groupItems?.passedGroupItems.length);

  const legend = (
    <ComponentHealthCheckLegend
      breadcrumbs={breadcrumbs}
      activeBreadcrumbs={activeBreadcrumbs}
      onClickBreadcrumbs={onClickBreadcrumbs}
      passingRate={passingRate}
    />
  );

  return (
    <div className={cx('component-health-check')}>
      {isLoading || !hasGroups ? (
        <div className={cx('content', 'state-content')}>
          {legend}
          {renderState()}
        </div>
      ) : (
        <ScrollWrapper hideTracksWhenNotNeeded updateOnResize>
          <div className={cx('content')}>
            {legend}
            {renderGroups(groupItems, isClickableGroupItem)}
          </div>
        </ScrollWrapper>
      )}
    </div>
  );
};
ComponentHealthCheckContent.propTypes = {
  widget: PropTypes.object.isRequired,
  fetchWidget: PropTypes.func.isRequired,
};

export const ComponentHealthCheck = ({
  widget,
  fetchWidget = () => {},
  clearQueryParams = () => {},
}) => {
  const settingsKey = JSON.stringify(widget.contentParameters);
  const appliedSettingsKeyRef = useRef(settingsKey);

  useEffect(() => {
    if (appliedSettingsKeyRef.current !== settingsKey) {
      appliedSettingsKeyRef.current = settingsKey;
      clearQueryParams();
    }
  }, [settingsKey, clearQueryParams]);

  // a new key remounts the content, so edited settings start the drill-down from the top level
  return (
    <ComponentHealthCheckContent key={settingsKey} widget={widget} fetchWidget={fetchWidget} />
  );
};
ComponentHealthCheck.propTypes = {
  widget: PropTypes.object.isRequired,
  fetchWidget: PropTypes.func,
  clearQueryParams: PropTypes.func,
};

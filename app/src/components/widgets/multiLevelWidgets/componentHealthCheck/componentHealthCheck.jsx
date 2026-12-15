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

import React, { Component, Fragment } from 'react';
import PropTypes from 'prop-types';
import { injectIntl, defineMessages } from 'react-intl';
import isEqual from 'fast-deep-equal';
import classNames from 'classnames/bind';
import { connect } from 'react-redux';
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

@injectIntl
@connect((state) => ({
  slugs: urlOrganizationAndProjectSelector(state),
  getStatisticsLink: statisticsLinkSelector(state),
}))
export class ComponentHealthCheck extends Component {
  static propTypes = {
    intl: PropTypes.object.isRequired,
    widget: PropTypes.object.isRequired,
    fetchWidget: PropTypes.func,
    clearQueryParams: PropTypes.func,
    getStatisticsLink: PropTypes.func.isRequired,
    slugs: PropTypes.shape({
      organizationSlug: PropTypes.string.isRequired,
      projectSlug: PropTypes.string.isRequired,
    }),
  };

  static defaultProps = {
    clearQueryParams: () => {},
    fetchWidget: () => {},
  };

  state = {
    activeBreadcrumbs: null,
    activeBreadcrumbId: 0,
    activeAttributes: [],
    isLoading: false,
  };

  componentDidUpdate(prevProps) {
    if (!isEqual(prevProps.widget.contentParameters, this.props.widget.contentParameters)) {
      this.clearState();
    }
  }

  onClickBreadcrumbs = (id) => {
    const { activeBreadcrumbs, activeAttributes, activeBreadcrumbId } = this.state;
    const {
      widget: { contentParameters },
    } = this.props;
    const attributes = contentParameters?.widgetOptions.attributeKeys;
    const newActiveAttributes = getNewActiveAttributes(
      activeBreadcrumbs[id].key,
      activeBreadcrumbs[id].additionalProperties.value,
      activeAttributes,
    );
    const newActiveBreadcrumbs = getNewActiveBreadcrumbs(
      id,
      activeBreadcrumbs,
      activeBreadcrumbId,
      attributes,
    );

    this.setState({
      activeBreadcrumbs: newActiveBreadcrumbs,
      activeBreadcrumbId: id,
      activeAttributes: newActiveAttributes,
      isLoading: true,
    });
    this.props
      .fetchWidget({
        attributes: newActiveAttributes.map((item) => item.value),
      })
      .then(() => {
        this.setState({
          isLoading: false,
        });
      });
  };

  onClickGroupItem = (value, passingRate, color) => {
    const { activeBreadcrumbId, activeBreadcrumbs, activeAttributes } = this.state;
    const {
      widget: { contentParameters },
    } = this.props;
    const attributes = contentParameters?.widgetOptions.attributeKeys;
    const newActiveBreadcrumbId = activeBreadcrumbId + 1;
    const additionalProperties = {
      value,
      passingRate,
      color,
    };
    const newActiveBreadcrumbs = getNewActiveBreadcrumbs(
      newActiveBreadcrumbId,
      activeBreadcrumbs,
      activeBreadcrumbId,
      attributes,
      additionalProperties,
    );
    const newActiveAttributes = getNewActiveAttributes(
      newActiveBreadcrumbs[activeBreadcrumbId].key,
      value,
      activeAttributes,
    );

    this.setState({
      activeBreadcrumbs: newActiveBreadcrumbs,
      activeBreadcrumbId: newActiveBreadcrumbId,
      activeAttributes: newActiveAttributes,
      isLoading: true,
    });
    this.props
      .fetchWidget({
        attributes: newActiveAttributes.map((item) => item.value),
      })
      .then(() => {
        this.setState({
          isLoading: false,
        });
      });
  };

  getSpecificTestListLink = (value) => {
    const { widget, getStatisticsLink } = this.props;
    const { activeBreadcrumbId, activeAttributes } = this.state;
    const attributes = widget.contentParameters?.widgetOptions.attributeKeys;
    const hasLaunchOwner = attributes?.includes(LAUNCH_OWNER_LEVEL_KEY) ?? false;
    const breadcrumbs = getBreadcrumbs(attributes, activeBreadcrumbId)[activeBreadcrumbId];
    const compositeAttributes =
      breadcrumbs && getNewActiveAttributes(breadcrumbs.key, value, activeAttributes);
    const launchOwner = compositeAttributes?.find(
      (attribute) => attribute.key === LAUNCH_OWNER_LEVEL_KEY,
    )?.value;
    const link = getStatisticsLink({
      statuses: [PASSED, FAILED, SKIPPED, INTERRUPTED].filter(
        (status) => !(widget.contentParameters?.widgetOptions.excludeSkipped && status === SKIPPED),
      ),
      launchesLimit: DEFAULT_LAUNCHES_LIMIT,
      compositeAttribute:
        compositeAttributes
          ?.filter((attribute) => attribute.key !== LAUNCH_OWNER_LEVEL_KEY)
          .map(formatAttribute)
          .join(',') || undefined,
      launchOwner,
      launchOwnerFilter: hasLaunchOwner,
      isLatest: widget.contentParameters.widgetOptions.latest,
    });
    const navigationParams = this.getDefaultLinkParams(widget.appliedFilters[0].id);

    return Object.assign(link, navigationParams);
  };

  getDefaultLinkParams = (filterId) => ({
    payload: {
      organizationSlug: this.props.slugs.organizationSlug,
      projectSlug: this.props.slugs.projectSlug,
      filterId,
      testItemIds: TEST_ITEMS_TYPE_LIST,
    },
    type: TEST_ITEM_PAGE,
  });

  getPassingRateValue = () =>
    Number(this.props.widget.contentParameters.widgetOptions.minPassingRate);

  getGroupItems = () => {
    const { widget } = this.props;
    const passingRate = this.getPassingRateValue();
    const failedGroupItems = [];
    const passedGroupItems = [];

    if (!widget.content.result) {
      return null;
    }

    widget.content.result.forEach((item) => {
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

  colorCalculator = (value) => {
    const passingRate = this.getPassingRateValue();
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

  clearState = () => {
    this.setState({
      activeBreadcrumbs: null,
      activeBreadcrumbId: 0,
      activeAttributes: [],
    });

    this.props.clearQueryParams();
  };

  renderGroups = (groupItems, isClickable) => {
    const { intl } = this.props;
    const { isLoading } = this.state;

    if (isLoading) {
      return (
        <div className={cx('state-wrapper')}>
          <WidgetStateMessage isLoading />
        </div>
      );
    }

    if (!groupItems?.failedGroupItems.length && !groupItems?.passedGroupItems.length) {
      return (
        <div className={cx('state-wrapper')}>
          <WidgetStateMessage
            title={intl.formatMessage(commonMessages.noDataTitle)}
            description={intl.formatMessage(commonMessages.noDataDescription)}
          />
        </div>
      );
    }

    return (
      <Fragment>
        {!!groupItems.failedGroupItems.length && (
          <GroupsSection
            sectionTitle={intl.formatMessage(messages.failedGroupsTitle)}
            itemsCount={groupItems.failedGroupItems.length}
            groups={groupItems.failedGroupItems}
            colorCalculator={this.colorCalculator}
            onClickGroupItem={this.onClickGroupItem}
            getSpecificTestListLink={this.getSpecificTestListLink}
            isClickable={isClickable}
          />
        )}
        {!!groupItems.passedGroupItems.length && (
          <GroupsSection
            sectionTitle={intl.formatMessage(messages.passedGroupsTitle)}
            itemsCount={groupItems.passedGroupItems.length}
            groups={groupItems.passedGroupItems}
            colorCalculator={this.colorCalculator}
            onClickGroupItem={this.onClickGroupItem}
            getSpecificTestListLink={this.getSpecificTestListLink}
            isClickable={isClickable}
          />
        )}
      </Fragment>
    );
  };

  render() {
    const { activeBreadcrumbs, activeBreadcrumbId } = this.state;
    const {
      widget: { contentParameters },
    } = this.props;
    const attributes = contentParameters?.widgetOptions.attributeKeys;
    const breadcrumbs = getBreadcrumbs(attributes, activeBreadcrumbId);
    const isClickableGroupItem =
      breadcrumbs.length > 1 &&
      activeBreadcrumbId !== (activeBreadcrumbs && activeBreadcrumbs.length - 1);

    return (
      <div className={cx('component-health-check')}>
        <ScrollWrapper hideTracksWhenNotNeeded>
          <div className={cx('content')}>
            <ComponentHealthCheckLegend
              breadcrumbs={breadcrumbs}
              activeBreadcrumbs={activeBreadcrumbs}
              onClickBreadcrumbs={this.onClickBreadcrumbs}
              passingRate={this.getPassingRateValue()}
            />
            {this.renderGroups(this.getGroupItems(), isClickableGroupItem)}
          </div>
        </ScrollWrapper>
      </div>
    );
  }
}

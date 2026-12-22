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
import { injectIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { connect } from 'react-redux';
import Parser from 'html-react-parser';
import OwnerIcon from 'common/img/owner-icon-inline.svg';
import {
  STATS_TOTAL,
  STATS_SKIPPED,
  STATS_PASSED,
  STATS_FAILED,
} from 'common/constants/statistics';
import {
  PRODUCT_BUG,
  TO_INVESTIGATE,
  AUTOMATION_BUG,
  SYSTEM_ISSUE,
} from 'common/constants/defectTypes';
import { formatAttribute, isEmptyObject } from 'common/utils';
import { Grid, ALIGN_CENTER, ALIGN_RIGHT } from 'components/main/grid';
import { TEST_ITEMS_TYPE_LIST } from 'controllers/testItem';
import { urlOrganizationAndProjectSelector } from 'controllers/pages';
import { ScrollWrapper } from 'components/main/scrollWrapper';
import { messages as commonMessages } from 'components/widgets/common/messages';
import { Breadcrumbs } from 'components/widgets/multiLevelWidgets/common/breadcrumbs';
import { NoDataAvailableMaterializedView } from 'components/widgets/multiLevelWidgets/common/noDataAvailableMaterializedView';
import { WidgetStateMessage } from 'pages/inside/dashboardItemPage/widgetsGrid/widget/widgetStateMessage';
import {
  getNewActiveAttributes,
  getBreadcrumbs,
  getNewActiveBreadcrumbs,
} from 'components/widgets/multiLevelWidgets/common/utils';
import {
  LAUNCH_OWNER_LEVEL_KEY,
  launchOwnerLevelMessages,
} from 'common/constants/launchOwnerLevel';
import { STATE_READY, STATE_RENDERING } from 'components/widgets/common/constants';
import isEqual from 'fast-deep-equal';
import {
  NAME,
  NAME_KEY,
  CUSTOM_COLUMN,
  CUSTOM_COLUMN_KEY,
  STATUS,
  STATUS_COLUMN_KEY,
  STATISTICS_COLUMN_KEY,
  DEFECT_COLUMN_KEY,
  PASS_RATE,
  PASS_RATE_KEY,
  SIZE_MIDDLE,
  BORDER,
} from './constants';
import {
  NameColumn,
  CustomColumn,
  StatusColumn,
  StatisticsColumn,
  DefectsColumn,
  PassingRateColumn,
} from './columns';
import { COLUMN_NAMES_MAP } from './messages';
import styles from './componentHealthCheckTable.scss';

const cx = classNames.bind(styles);

const columnComponentsMap = {
  [NAME_KEY]: NameColumn,
  [CUSTOM_COLUMN_KEY]: CustomColumn,
  [STATUS_COLUMN_KEY]: StatusColumn,
  [STATISTICS_COLUMN_KEY]: StatisticsColumn,
  [DEFECT_COLUMN_KEY]: DefectsColumn,
  [PASS_RATE_KEY]: PassingRateColumn,
};

const COLUMNS_SEQUENCE = [
  NAME,
  CUSTOM_COLUMN,
  STATUS,
  PASS_RATE,
  STATS_TOTAL,
  STATS_PASSED,
  STATS_FAILED,
  STATS_SKIPPED,
  PRODUCT_BUG,
  AUTOMATION_BUG,
  SYSTEM_ISSUE,
  TO_INVESTIGATE,
];

const COLUMNS_KEYS_MAP = {
  [NAME]: NAME_KEY,
  [CUSTOM_COLUMN]: CUSTOM_COLUMN_KEY,
  [PASS_RATE]: PASS_RATE_KEY,
  [STATS_TOTAL]: STATISTICS_COLUMN_KEY,
  [STATS_PASSED]: STATISTICS_COLUMN_KEY,
  [STATS_FAILED]: STATISTICS_COLUMN_KEY,
  [STATS_SKIPPED]: STATISTICS_COLUMN_KEY,
  [PRODUCT_BUG]: DEFECT_COLUMN_KEY,
  [AUTOMATION_BUG]: DEFECT_COLUMN_KEY,
  [SYSTEM_ISSUE]: DEFECT_COLUMN_KEY,
  [TO_INVESTIGATE]: DEFECT_COLUMN_KEY,
  [STATUS]: STATUS_COLUMN_KEY,
};

const getGridAlign = (type) => {
  switch (type) {
    case STATISTICS_COLUMN_KEY:
      return ALIGN_RIGHT;
    case STATUS_COLUMN_KEY:
      return ALIGN_CENTER;
    case DEFECT_COLUMN_KEY:
      return ALIGN_CENTER;
    case PASS_RATE_KEY:
      return ALIGN_RIGHT;
    default:
      return null;
  }
};

const getColumn = (name, customProps, customColumn) => {
  const align = getGridAlign(COLUMNS_KEYS_MAP[name]);
  const size = name === CUSTOM_COLUMN && SIZE_MIDDLE;

  return {
    id: name,
    title: COLUMN_NAMES_MAP[name](customColumn),
    border: BORDER,
    align,
    size,
    component: (data) => columnComponentsMap[COLUMNS_KEYS_MAP[name]](data, name, customProps),
  };
};

@injectIntl
@connect((state) => ({
  slugs: urlOrganizationAndProjectSelector(state),
}))
export class ComponentHealthCheckTable extends Component {
  static propTypes = {
    intl: PropTypes.object.isRequired,
    widget: PropTypes.object.isRequired,
    fetchWidget: PropTypes.func,
    clearQueryParams: PropTypes.func,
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

  onClickAttribute = (value, passingRate, color) => {
    const { activeBreadcrumbs, activeBreadcrumbId, activeAttributes } = this.state;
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

  getCustomColumn = () => this.props.widget.contentParameters?.widgetOptions.customColumn;

  getContentResult = () =>
    !isEmptyObject(this.props.widget.content) && [
      ...this.props.widget.content.result,
      { total: this.props.widget.content.total },
    ];

  getPassingRateValue = () =>
    Number(this.props.widget.contentParameters?.widgetOptions.minPassingRate);

  getActiveCompositeAttributes = (value) => {
    const { activeBreadcrumbId, activeAttributes } = this.state;
    const { widget } = this.props;
    const attributes = widget.contentParameters?.widgetOptions.attributeKeys;

    return getNewActiveAttributes(
      getBreadcrumbs(attributes, activeBreadcrumbId)[activeBreadcrumbId].key,
      value,
      activeAttributes,
    );
  };

  getCompositeAttributes = (value) => {
    const compositeAttributes = this.getActiveCompositeAttributes(value);

    return (
      compositeAttributes
        .filter((attribute) => attribute.key !== LAUNCH_OWNER_LEVEL_KEY)
        .map(formatAttribute)
        .join(',') || undefined
    );
  };

  getLaunchOwner = (value) => {
    const compositeAttributes = this.getActiveCompositeAttributes(value);

    return compositeAttributes.find((attribute) => attribute.key === LAUNCH_OWNER_LEVEL_KEY)?.value;
  };

  isClickableAttribute = () => {
    const { activeBreadcrumbs, activeBreadcrumbId } = this.state;
    const {
      widget: { contentParameters },
    } = this.props;
    const attributes = contentParameters?.widgetOptions.attributeKeys;
    const breadcrumbs = getBreadcrumbs(attributes, activeBreadcrumbId);

    return (
      breadcrumbs.length > 1 &&
      activeBreadcrumbId !== (activeBreadcrumbs && activeBreadcrumbs.length - 1)
    );
  };

  getColumns = () => {
    const {
      intl: { formatMessage },
      widget,
      slugs: { organizationSlug, projectSlug },
    } = this.props;
    const attributes = widget.contentParameters?.widgetOptions.attributeKeys;
    const hasLaunchOwner = attributes?.includes(LAUNCH_OWNER_LEVEL_KEY) ?? false;
    const customProps = {
      minPassingRate: this.getPassingRateValue(),
      formatMessage,
      isLatest: widget.contentParameters?.widgetOptions.latest,
      linkPayload: {
        filterId: widget.appliedFilters[0]?.id,
        testItemIds: TEST_ITEMS_TYPE_LIST,
        organizationSlug,
        projectSlug,
      },
      getCompositeAttributes: this.getCompositeAttributes,
      getLaunchOwner: this.getLaunchOwner,
      launchOwnerFilter: hasLaunchOwner,
      onClickAttribute: this.onClickAttribute,
      isClickableAttribute: this.isClickableAttribute(),
      excludeSkipped: widget.contentParameters?.widgetOptions.excludeSkipped,
    };
    const customColumn = this.getCustomColumn();

    return COLUMNS_SEQUENCE.reduce((columns, item) => {
      if (!customColumn && item === CUSTOM_COLUMN) {
        return columns;
      }

      if (widget.contentParameters?.widgetOptions.excludeSkipped && item === STATS_SKIPPED) {
        return columns;
      }

      return [...columns, getColumn(item, customProps, customColumn)];
    }, []);
  };

  clearState = () => {
    this.setState({
      activeBreadcrumbs: null,
      activeBreadcrumbId: 0,
      activeAttributes: [],
    });

    this.props.clearQueryParams();
  };

  render() {
    const { activeBreadcrumbs, activeBreadcrumbId, isLoading } = this.state;
    const {
      widget: { contentParameters },
      intl: { formatMessage },
    } = this.props;
    const state = contentParameters?.widgetOptions.state;
    const attributes = contentParameters?.widgetOptions.attributeKeys;
    const breadcrumbs = getBreadcrumbs(attributes, activeBreadcrumbId);
    const columns = this.getColumns();
    const data = this.getContentResult();

    let stateMessage;
    if (isLoading) {
      stateMessage = <WidgetStateMessage isLoading />;
    } else if (state === STATE_RENDERING) {
      stateMessage = <NoDataAvailableMaterializedView state={state} isLoading={isLoading} />;
    } else {
      stateMessage = (
        <WidgetStateMessage
          title={formatMessage(commonMessages.noDataTitle)}
          description={formatMessage(commonMessages.noDataDescription)}
        />
      );
    }

    return (
      <div className={cx('component-health-check-table')}>
        <ScrollWrapper hideTracksWhenNotNeeded updateOnResize>
          <div className={cx('breadcrumbs-wrap')}>
            <Breadcrumbs
              breadcrumbs={breadcrumbs}
              activeBreadcrumbs={activeBreadcrumbs}
              onClickBreadcrumbs={this.onClickBreadcrumbs}
              getKeyLabel={(key) =>
                key === LAUNCH_OWNER_LEVEL_KEY
                  ? formatMessage(launchOwnerLevelMessages.ownerLevelOption)
                  : key
              }
              getKeyIcon={(key) => (key === LAUNCH_OWNER_LEVEL_KEY ? Parser(OwnerIcon) : null)}
              isRedesigned
            />
          </div>
          {data && state === STATE_READY && !isLoading ? (
            <Fragment>
              <Grid columns={columns} data={data} />
            </Fragment>
          ) : (
            <div className={cx('no-data-wrapper')}>{stateMessage}</div>
          )}
        </ScrollWrapper>
      </div>
    );
  }
}

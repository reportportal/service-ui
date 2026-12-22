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

import React, { Component } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { defineMessages, injectIntl, FormattedMessage } from 'react-intl';
import { InputSwitcher } from 'components/inputs/inputSwitcher';
import { PLUGIN_DISABLED_MESSAGES_BY_GROUP_TYPE } from 'components/integrations/messages';
import { PluginIcon } from 'components/integrations/elements/pluginIcon';
import styles from './infoSection.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  showMore: {
    id: 'InfoSection.showMore',
    defaultMessage: 'Show more',
  },
  version: {
    id: 'InfoSection.version',
    defaultMessage: 'version',
  },
});

@injectIntl
export class InfoSection extends Component {
  static propTypes = {
    intl: PropTypes.object.isRequired,
    description: PropTypes.oneOfType([PropTypes.object, PropTypes.array, PropTypes.string]),
    title: PropTypes.string.isRequired,
    data: PropTypes.object.isRequired,
    onToggleActive: PropTypes.func,
    showToggleConfirmationModal: PropTypes.func,
    /** An action beside the on/off switch — see the plugins page, which puts Upgrade there. */
    headerAction: PropTypes.node,
    /** A mark beside the plugin's name — the plugins page puts provenance there. */
    afterTitle: PropTypes.node,
    /** Replaces the version line under the name — the plugins page puts its meta row there. */
    meta: PropTypes.node,
    isGlobal: PropTypes.bool,
    pluginDetails: PropTypes.object,
  };

  static defaultProps = {
    description: '',
    onToggleActive: () => {},
    showToggleConfirmationModal: () => {},
    headerAction: null,
    afterTitle: null,
    meta: null,
    isGlobal: false,
    pluginDetails: {},
  };

  state = {
    withShowMore: false,
    expanded: false,
    isEnabled: this.props.data.enabled,
  };

  componentDidMount() {
    this.checkIfTheExpandButtonNeeded();
  }

  toggleActiveHandler = () => {
    this.setState({
      isEnabled: !this.state.isEnabled,
    });

    this.props.onToggleActive({ ...this.props.data, enabled: this.state.isEnabled }).catch(() => {
      this.setState({
        isEnabled: this.props.data.enabled,
      });
    });
  };

  checkIfTheExpandButtonNeeded = () => {
    const descriptionHeight = parseInt(
      window.getComputedStyle(this.descriptionRef.current).height,
      10,
    );

    if (descriptionHeight > 60) {
      this.setState({
        withShowMore: true,
        expanded: false,
      });
    }
  };

  descriptionRef = React.createRef();

  expandDescription = () =>
    this.setState({
      expanded: true,
    });

  onChangeHandler = () => {
    const {
      data: { name },
      title,
      showToggleConfirmationModal,
      pluginDetails: { pluginLocation },
    } = this.props;
    const { isEnabled } = this.state;

    showToggleConfirmationModal(
      isEnabled,
      title || name,
      this.toggleActiveHandler,
      pluginLocation,
      name,
    );
  };

  render() {
    const {
      intl: { formatMessage },
      data: { groupType },
      title,
      afterTitle,
      meta,
      description,
      isGlobal,
      pluginDetails: { disabledPluginTooltip, version },
    } = this.props;
    const { expanded, withShowMore, isEnabled } = this.state;
    const isPartiallyShown = withShowMore && !expanded;
    const heading = <h2 className={cx('title')}>{title}</h2>;

    return (
      <div className={cx('info-section')}>
        <PluginIcon className={cx('logo')} pluginData={this.props.data} alt={title} />
        <div className={cx('description-block')}>
          {/* the mark sits beside the heading, not in it: the heading stays the plugin's name
              alone, and screens without a mark keep the bare heading they always had */}
          {afterTitle ? (
            <div className={cx('title-row')} data-automation-id="infoSectionTitleRow">
              {heading}
              {afterTitle}
            </div>
          ) : (
            heading
          )}
          {meta ||
            (version && (
              <span className={cx('version')}>
                {`${formatMessage(messages.version)} ${version}`}
              </span>
            ))}
          {isGlobal && (
            <div className={cx('switcher-block')}>
              <span className={cx('switcher-status')}>
                {isEnabled ? (
                  <FormattedMessage id={'Common.on'} defaultMessage={'On'} />
                ) : (
                  <FormattedMessage id={'Common.off'} defaultMessage={'Off'} />
                )}
              </span>
              <div
                className={cx('switcher')}
                title={
                  isEnabled
                    ? ''
                    : disabledPluginTooltip ||
                      formatMessage(PLUGIN_DISABLED_MESSAGES_BY_GROUP_TYPE[groupType], {
                        name: title,
                      })
                }
              >
                <InputSwitcher value={isEnabled} onChange={this.onChangeHandler} />
              </div>
              {this.props.headerAction}
            </div>
          )}
          <p
            ref={this.descriptionRef}
            className={cx('description', { 'partially-shown': isPartiallyShown })}
          >
            {description}
          </p>
          {isPartiallyShown && (
            <button className={cx('expand-button')} onClick={this.expandDescription}>
              {formatMessage(messages.showMore)}
            </button>
          )}
        </div>
      </div>
    );
  }
}

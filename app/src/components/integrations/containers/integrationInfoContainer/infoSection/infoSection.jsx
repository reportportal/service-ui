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
import { Toggle } from '@reportportal/ui-kit';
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
  enabled: {
    id: 'InfoSection.enabled',
    defaultMessage: 'Enabled',
  },
  disabled: {
    id: 'InfoSection.disabled',
    defaultMessage: 'Disabled',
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
    /** An action left of the switch, with `asideActions` — the plugins page puts Manage License
     * there. */
    leadingAction: PropTypes.node,
    /** The switch and the actions on the right of the header, on one line, with the switch
     * labelled Enabled or Disabled — as the plugins page draws it. Off, the older bordered row
     * under the version. */
    asideActions: PropTypes.bool,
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
    leadingAction: null,
    asideActions: false,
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
    this.watchDescriptionWidth();
  }

  componentWillUnmount() {
    this.descriptionObserver?.disconnect();
  }

  // Beside the actions the description's width changes after the first measure: Upgrade Version
  // only turns up once the plugin's details load, and the window can be resized. So Show more
  // follows the width both ways here. Other pages keep the full width and the single measure.
  watchDescriptionWidth = () => {
    if (
      !(this.props.isGlobal && this.props.asideActions) ||
      typeof ResizeObserver === 'undefined'
    ) {
      return;
    }
    this.descriptionObserver = new ResizeObserver(this.recheckShowMore);
    this.descriptionObserver.observe(this.descriptionRef.current);
  };

  recheckShowMore = () => {
    // what the user opened stays open, with Show more kept for it
    if (this.state.expanded || !this.descriptionRef.current) {
      return;
    }
    // the whole text's height: a clipped description is only 60px on screen
    const overflows = this.descriptionRef.current.scrollHeight > 60;

    if (overflows !== this.state.withShowMore) {
      this.setState({ withShowMore: overflows });
    }
  };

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

  switcherTitle = () => {
    const {
      intl: { formatMessage },
      data: { groupType },
      title,
      pluginDetails: { disabledPluginTooltip },
    } = this.props;

    return this.state.isEnabled
      ? ''
      : disabledPluginTooltip ||
          formatMessage(PLUGIN_DISABLED_MESSAGES_BY_GROUP_TYPE[groupType], {
            name: title,
          });
  };

  // Installed. Default and Update Available: [Manage License] [switch Enabled] [Upgrade Version],
  // right-aligned beside the plugin's text, with no row of their own.
  renderAsideActions = () => {
    const { formatMessage } = this.props.intl;
    const { isEnabled } = this.state;

    return (
      <div className={cx('aside-actions')} data-automation-id="infoSectionActions">
        {this.props.leadingAction}
        <div className={cx('aside-switcher')} title={this.switcherTitle()}>
          <Toggle
            className={cx('aside-toggle')}
            value={isEnabled}
            onChange={this.onChangeHandler}
            data-automation-id="pluginEnabledToggle"
          >
            {formatMessage(isEnabled ? messages.enabled : messages.disabled)}
          </Toggle>
        </div>
        {this.props.headerAction}
      </div>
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
    const withAside = isGlobal && this.props.asideActions;
    const descriptionText = (
      <>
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
      </>
    );

    return (
      <div className={cx('info-section', { 'with-aside-actions': withAside })}>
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
          {isGlobal && !this.props.asideActions && (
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
          {withAside ? (
            // the name and the meta row keep the whole column; only the description gives up room
            // to the actions, which sit level with it on the right (27032:9186)
            <div className={cx('description-row')}>
              <div className={cx('description-column')}>{descriptionText}</div>
              {this.renderAsideActions()}
            </div>
          ) : (
            descriptionText
          )}
        </div>
      </div>
    );
  }
}

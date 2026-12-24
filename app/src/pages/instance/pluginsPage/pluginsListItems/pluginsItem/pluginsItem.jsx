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

import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { injectIntl, defineMessages } from 'react-intl';
import classNames from 'classnames/bind';
import Parser from 'html-react-parser';
import { Button, SpinLoader } from '@reportportal/ui-kit';
import UpgradeIcon from 'common/img/newIcons/upgrade-inline.svg';
import WarningIcon from 'common/img/newIcons/warning-inline.svg';
import { PLUGIN_DISABLED_MESSAGES_BY_GROUP_TYPE } from 'components/integrations/messages';
import { PluginIcon } from 'components/integrations/elements/pluginIcon';
import { PLUGIN_TIERS } from 'common/constants/pluginTiers';
import { PluginBadge, BADGE_TONES } from '../../pluginBadge';
import { PluginTrustMark } from '../../pluginTrustMark';
import { formatAdvisorySeverity } from '../../advisorySeverity';
import {
  getDescription,
  getDisplayName,
  getRowAction,
  getRowBadges,
  getRowAdvisorySeverity,
  getRowIncompatibility,
  getRowInstallState,
  getRowState,
  isAvailableRow,
  ROW_ACTIONS,
  ROW_BADGES,
  ROW_INSTALL_STATES,
  ROW_STATES,
} from '../../pluginsCatalog/utils';
import { VersionMark, VERSION_MARK_TONES } from '../../versionMark';
import styles from './pluginsItem.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  // the version left the row in favour of the design's name-only title line, so it is what the
  // name says on hover
  versionHint: {
    id: 'PluginItem.versionHint',
    defaultMessage: 'Version {version}',
  },
  free: {
    id: 'PluginItem.free',
    defaultMessage: 'Free',
  },
  premium: {
    id: 'PluginItem.premium',
    defaultMessage: 'Premium',
  },
  [ROW_ACTIONS.INSTALL]: {
    id: 'PluginItem.install',
    defaultMessage: 'Install',
  },
  // the same words, and the same id, as the plugin page's own upgrade action
  [ROW_ACTIONS.UPDATE]: {
    id: 'PluginItem.upgradeVersionAction',
    defaultMessage: 'Upgrade Version',
  },
  [ROW_ACTIONS.DISCOVER_PREMIUM]: {
    id: 'PluginItem.discoverPremium',
    defaultMessage: 'Discover Premium',
  },
  securityRisk: {
    id: 'PluginItem.securityRiskBadge',
    defaultMessage: 'Security risk',
  },
  [ROW_BADGES.ADVISORY]: {
    id: 'PluginItem.advisoryBadge',
    defaultMessage: 'Advisory',
  },
  advisoryBadgeWithSeverity: {
    id: 'PluginItem.advisoryBadgeWithSeverity',
    defaultMessage: 'Advisory — {severity}',
  },
  [ROW_BADGES.BLOCKED]: {
    id: 'PluginItem.blockedBadge',
    defaultMessage: 'Blocked',
  },
  [ROW_BADGES.REMOVED]: {
    id: 'PluginItem.removedBadge',
    defaultMessage: 'Removed from registry',
  },
  [ROW_STATES.DISABLED]: {
    id: 'PluginItem.disabledState',
    defaultMessage: 'Disabled',
  },
  [ROW_STATES.NOT_CONFIGURED]: {
    id: 'PluginItem.notConfiguredState',
    defaultMessage: 'Not configured',
  },
  notConfiguredHint: {
    id: 'PluginItem.notConfiguredHint',
    defaultMessage: 'Configure or add an integration to start using this plugin.',
  },
  uploadedManuallyBadge: {
    id: 'PluginItem.uploadedManuallyBadge',
    defaultMessage: 'Uploaded Manually',
  },
  uploadedManuallyHint: {
    id: 'PluginItem.uploadedManuallyHint',
    defaultMessage:
      'Uploaded manually — the marketplace has no record of this plugin, so no version or security'
      + ' updates are shown for it.',
  },
  // Fixed-shape sentences, deliberately. The operator's own reason is unbounded and belongs on the
  // plugin page; a list tooltip that can be any length is a list that jumps about. What a reader
  // needs here is when it happened and where to go for the rest.
  advisoryHint: {
    id: 'PluginItem.advisoryHint',
    defaultMessage:
      'A security advisory was attached on {date}. Open the plugin page for details.',
  },
  advisoryHintUndated: {
    id: 'PluginItem.advisoryHintUndated',
    defaultMessage: 'A security advisory is attached. Open the plugin page for details.',
  },
  blockedHint: {
    id: 'PluginItem.blockedHint',
    defaultMessage:
      "Blocked on {date}. This version keeps running but can't be reinstalled or downgraded to."
      + ' Open the plugin page for details.',
  },
  blockedHintUndated: {
    id: 'PluginItem.blockedHintUndated',
    defaultMessage:
      "Blocked by the marketplace. This version keeps running but can't be reinstalled or"
      + ' downgraded to. Open the plugin page for details.',
  },
  removedHint: {
    id: 'PluginItem.removedHint',
    defaultMessage:
      'Removed from the marketplace on {date}. It keeps running, but no version can be installed'
      + ' or rolled back to. Open the plugin page for details.',
  },
  removedHintUndated: {
    id: 'PluginItem.removedHintUndated',
    defaultMessage:
      'Removed from the marketplace. It keeps running, but no version can be installed or rolled'
      + ' back to. Open the plugin page for details.',
  },
  [ROW_INSTALL_STATES.INSTALLING]: {
    id: 'PluginItem.installingState',
    defaultMessage: 'Installing…',
  },
  [ROW_INSTALL_STATES.FAILED]: {
    id: 'PluginItem.installFailedState',
    defaultMessage: 'Install failed',
  },
  incompatible: {
    id: 'PluginItem.incompatible',
    defaultMessage: 'Needs ReportPortal {requires}. This instance runs {productVersion}.',
  },
  incompatibleNoRelease: {
    id: 'PluginItem.incompatibleNoRelease',
    defaultMessage: "This version doesn't run on the release this instance uses.",
  },
  installedIncompatible: {
    id: 'PluginItem.installedIncompatible',
    defaultMessage:
      'Version {version} supports ReportPortal {requires}. This instance runs {productVersion}.',
  },
  installedIncompatibleReason: {
    id: 'PluginItem.installedIncompatibleReason',
    defaultMessage:
      'Version {version} supports ReportPortal {requires}. This instance runs {productVersion}.'
      + ' Marketplace note: {reason}',
  },
  installedIncompatibleNoRelease: {
    id: 'PluginItem.installedIncompatibleNoRelease',
    defaultMessage: "Version {version} doesn't support the ReportPortal release this instance runs.",
  },
  installedIncompatibleNoReleaseReason: {
    id: 'PluginItem.installedIncompatibleNoReleaseReason',
    defaultMessage:
      "Version {version} doesn't support the ReportPortal release this instance runs."
      + ' Marketplace note: {reason}',
  },
  updateWithheld: {
    id: 'PluginItem.updateWithheld',
    defaultMessage:
      'Version {version} is available but needs ReportPortal {requires}. This instance runs'
      + ' {productVersion}.',
  },
  updateNewestHere: {
    id: 'PluginItem.updateNewestHere',
    defaultMessage: 'Version {update} is the newest that runs here.',
  },
  updateWithheldNoRelease: {
    id: 'PluginItem.updateWithheldNoRelease',
    defaultMessage: "Version {version} is available but doesn't run on the release this instance uses.",
  },
});

// The ui-kit calls the bordered variant `ghost` and the borderless one `text`. As drawn in the
// catalogue frames (26984:10772, 26984:11283): Upgrade Version is a borderless text action with an
// icon, Discover Premium the bordered one, Install the filled one.
const ACTION_VARIANTS = {
  [ROW_ACTIONS.INSTALL]: 'primary',
  [ROW_ACTIONS.UPDATE]: 'text',
  [ROW_ACTIONS.DISCOVER_PREMIUM]: 'ghost',
};

const BADGE_HINTS = {
  [ROW_BADGES.ADVISORY]: [messages.advisoryHint, messages.advisoryHintUndated],
  [ROW_BADGES.BLOCKED]: [messages.blockedHint, messages.blockedHintUndated],
  [ROW_BADGES.REMOVED]: [messages.removedHint, messages.removedHintUndated],
};

/** When the thing the badge is about happened, from whichever block records it. */
const badgeDate = (marketplace, badge) => {
  if (badge === ROW_BADGES.ADVISORY) {
    return marketplace?.advisory?.attachedAt || null;
  }
  if (badge === ROW_BADGES.BLOCKED) {
    return marketplace?.blocked?.blockedAt || null;
  }

  return marketplace?.removed?.removed || null;
};

/**
 * Which sentence says the running version is out of range: the range and the release to quote when
 * both are known, and the operator's reason when there is one; otherwise only that it does not run.
 */
const runningMessage = ({ requires, productVersion, reason }) => {
  if (requires && productVersion) {
    return reason ? messages.installedIncompatibleReason : messages.installedIncompatible;
  }

  return reason
    ? messages.installedIncompatibleNoReleaseReason
    : messages.installedIncompatibleNoRelease;
};

@injectIntl
export class PluginsItem extends Component {
  static propTypes = {
    intl: PropTypes.object.isRequired,
    data: PropTypes.object.isRequired,
    onClick: PropTypes.func,
    onRowAction: PropTypes.func,
    /** This row is where the plugin just installed ended up. */
    highlighted: PropTypes.bool,
    /** The ReportPortal release this instance reports, quoted when explaining a refusal. */
    productVersion: PropTypes.string,
  };

  static defaultProps = {
    onClick: () => {},
    onRowAction: () => {},
    highlighted: false,
    productVersion: null,
  };

  rowRef = React.createRef();

  // A row that arrived below the fold is a row nobody sees change colour. Scrolled only when it
  // is actually out of view, so a highlight on a row already on screen does not yank the page.
  componentDidMount() {
    if (this.props.highlighted) {
      this.scrollIntoViewIfNeeded();
    }
  }

  componentDidUpdate(previous) {
    if (this.props.highlighted && !previous.highlighted) {
      this.scrollIntoViewIfNeeded();
    }
  }

  scrollIntoViewIfNeeded = () => {
    const node = this.rowRef.current;
    if (!node || typeof node.getBoundingClientRect !== 'function') {
      return;
    }
    const { top, bottom } = node.getBoundingClientRect();
    const visible = top >= 0 && bottom <= (window.innerHeight || 0);
    if (!visible && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  itemClickHandler = () => {
    this.props.onClick(this.props.data);
  };

  /** The fixed-shape sentence a marketplace badge carries, dated where a date exists. */
  badgeHint = (badge) => {
    const [dated, undated] = BADGE_HINTS[badge] || [];
    if (!dated) {
      return undefined;
    }
    const { formatMessage, formatDate } = this.props.intl;
    const when = badgeDate(this.props.data.marketplace, badge);

    return when
      ? formatMessage(dated, {
          date: formatDate(when, { day: 'numeric', month: 'short', year: 'numeric' }),
        })
      : formatMessage(undated);
  };

  /**
   * Why the row will not offer the build. `running` means the plugin this instance already runs
   * has fallen out of range, so the sentence is about the installed version and quotes the
   * operator's ceiling reason where there is one. Otherwise `newer` says whether an update is
   * being held back or the plugin has no newer build at all; either way the sentence needs both
   * the declared range and the release to quote, and says only that it does not run without them.
   * `update` is an older build service-api offers instead, named after the withheld one.
   */
  incompatibilityReason = ({ version, requires, newer, running, reason, update }) => {
    const { formatMessage } = this.props.intl;
    const { productVersion } = this.props;

    if (running) {
      return formatMessage(runningMessage({ requires, productVersion, reason }), {
        version,
        requires,
        productVersion,
        reason,
      });
    }

    if (newer) {
      const withheld =
        requires && productVersion
          ? formatMessage(messages.updateWithheld, { version, requires, productVersion })
          : formatMessage(messages.updateWithheldNoRelease, { version });

      // an older build that does run here may be on offer, and it is the one UPDATE installs
      return update ? `${withheld} ${formatMessage(messages.updateNewestHere, { update })}` : withheld;
    }

    return requires && productVersion
      ? formatMessage(messages.incompatible, { requires, productVersion })
      : formatMessage(messages.incompatibleNoRelease);
  };

  /**
   * What the Security risk tag says on hover: which signal it is — the severity first, for an
   * advisory — and the fixed-shape sentence about it. The tag itself is one word for all three,
   * as the design draws it, so the cause lives here.
   */
  securityRiskHint = (badge, severity) => {
    const hint = this.badgeHint(badge);
    const { formatMessage } = this.props.intl;
    const cause =
      badge === ROW_BADGES.ADVISORY && severity
        ? formatMessage(messages.advisoryBadgeWithSeverity, {
            severity: formatAdvisorySeverity(formatMessage, severity),
          })
        : formatMessage(messages[badge]);

    return hint ? `${cause}. ${hint}` : cause;
  };

  rowActionHandler = (action) => (event) => {
    event.stopPropagation();
    this.props.onRowAction(action, this.props.data);
  };

  render() {
    const {
      intl: { formatMessage },
      data: {
        enabled,
        groupType,
        tier,
        trust,
        details: { version, disabledPluginTooltip } = {},
      },
      data,
    } = this.props;
    const displayName = getDisplayName(data);
    const description = getDescription(data);
    const isInAvailablePluginList = isAvailableRow(data);
    const badges = getRowBadges(data);
    const rowState = getRowState(data);
    const rowAction = getRowAction(data);
    const installState = getRowInstallState(data);
    const incompatible = getRowIncompatibility(data);
    const advisorySeverity = getRowAdvisorySeverity(data);

    return (
      <div
        ref={this.rowRef}
        className={cx('plugins-list-item', { highlighted: this.props.highlighted })}
        data-automation-id="pluginRow"
        data-highlighted={this.props.highlighted || undefined}
        data-install-state={installState || undefined}
        onClick={this.itemClickHandler}
        title={
          enabled || isInAvailablePluginList
            ? ''
            : disabledPluginTooltip ||
              formatMessage(PLUGIN_DISABLED_MESSAGES_BY_GROUP_TYPE[groupType], {
                name: displayName,
              })
        }
      >
        <div className={cx('plugins-info-block')}>
          <PluginIcon
            className={cx('plugins-image')}
            pluginData={this.props.data}
            alt={displayName}
          />
          <div className={cx('plugins-info')}>
            <div className={cx('plugins-info-content')}>
              <span
                className={cx('plugins-name')}
                data-automation-id="pluginName"
                title={version ? formatMessage(messages.versionHint, { version }) : undefined}
              >
                {displayName}
              </span>
              {/* Who stands behind it, as the design's verified seal. Who wrote it and which
                  version runs are not on the row any more: the design's title line is the name
                  and its marks only, and the version is what the name says on hover. */}
              <PluginTrustMark trust={trust} />
              {/* Hand-installed, said on the row as well as on the plugin page: an admin scanning
                  a list should not have to open a plugin to learn the marketplace knows nothing
                  about it. Quiet grey — it is provenance, not a warning. */}
              {data.handInstalled && (
                <PluginBadge
                  tone={BADGE_TONES.PROVENANCE}
                  data-automation-id="pluginBadge"
                  data-badge="UPLOADED_MANUALLY"
                  title={formatMessage(messages.uploadedManuallyHint)}
                >
                  {formatMessage(messages.uploadedManuallyBadge)}
                </PluginBadge>
              )}
              {/* Premium on either half of the list: a paid plugin is paid whether it is
                  installed or on offer. There is no Free badge — no design row carries one. */}
              {tier === PLUGIN_TIERS.PREMIUM && (
                <PluginBadge
                  tone={BADGE_TONES.PREMIUM_LABEL}
                  data-automation-id="pluginBadge"
                  data-badge={tier}
                >
                  {formatMessage(messages.premium)}
                </PluginBadge>
              )}
              {/* Amber, and it says what the build wants rather than only that something is
                  wrong. It sat beside the version; with the version gone from the row it sits with
                  the other marks in the title line. */}
              {incompatible && (
                <VersionMark
                  tone={VERSION_MARK_TONES.INCOMPATIBLE}
                  automationId="pluginIncompatibleMark"
                  tooltipContent={this.incompatibilityReason(incompatible)}
                />
              )}
            </div>
            {/* absent rather than blank: a row with nothing to say says nothing */}
            {description && (
              <p className={cx('plugins-description')} data-automation-id="pluginDescription">
                {description}
              </p>
            )}
          </div>
        </div>
        <div className={cx('plugins-additional-block')}>
          {/* The marketplace health signal, one per row at the highest severity, beside the
              action rather than under the name: the design's Security risk tag. Which signal it
              is — advisory, block, removal — is said on hover. */}
          {badges.map((badge) => (
            <PluginBadge
              key={badge}
              tone={BADGE_TONES.STATUS_DANGER}
              data-automation-id="pluginBadge"
              data-badge={badge}
              data-severity={badge === ROW_BADGES.ADVISORY ? advisorySeverity : undefined}
              title={this.securityRiskHint(badge, advisorySeverity)}
            >
              {Parser(WarningIcon)}
              {formatMessage(messages.securityRisk)}
            </PluginBadge>
          ))}
          {/* An install of this row's own plugin takes the slot whole while it runs: it is the
              answer to what is happening here, and the button it replaces is the one that must
              not be pressed a second time. Rendered in place of that button rather than beside
              it, so there is nothing left to click. */}
          {installState === ROW_INSTALL_STATES.INSTALLING ? (
            <div className={cx('plugins-row-action')} data-automation-id="pluginRowInstalling">
              <Button
                variant={ACTION_VARIANTS[rowAction] || ACTION_VARIANTS[ROW_ACTIONS.INSTALL]}
                icon={<SpinLoader />}
                disabled
              >
                {formatMessage(messages[ROW_INSTALL_STATES.INSTALLING])}
              </Button>
            </div>
          ) : (
            <>
              {/* Beside the action, not instead of it: what the row says about a failure is
                  which plugin it happened to, and the next thing to do about it is to try
                  again. What went wrong was said when it happened, by the notification the
                  error code is classified into. */}
              {installState === ROW_INSTALL_STATES.FAILED && (
                <PluginBadge
                  tone={BADGE_TONES.DANGER}
                  data-automation-id="pluginRowInstallError"
                  data-install-state={installState}
                >
                  {formatMessage(messages[ROW_INSTALL_STATES.FAILED])}
                </PluginBadge>
              )}
              {/* State first, and instead of the action: a plugin that is switched off has
                  nothing to offer here, and the design puts the state where the action would
                  have been. */}
              {rowState && (
                <PluginBadge
                  tone={BADGE_TONES.STATUS}
                  title={
                    rowState === ROW_STATES.NOT_CONFIGURED
                      ? formatMessage(messages.notConfiguredHint)
                      : undefined
                  }
                  data-automation-id="pluginRowState"
                  data-state={rowState}
                >
                  {rowState === ROW_STATES.NOT_CONFIGURED && Parser(WarningIcon)}
                  {formatMessage(messages[rowState])}
                </PluginBadge>
              )}
              {!rowState && rowAction && (
                <div
                  className={cx('plugins-row-action')}
                  data-automation-id="pluginRowAction"
                  data-action={rowAction}
                >
                  <Button
                    variant={ACTION_VARIANTS[rowAction]}
                    icon={rowAction === ROW_ACTIONS.UPDATE ? Parser(UpgradeIcon) : null}
                    // the server would refuse this install; the row says so instead of letting
                    // the user find out from the error that follows the click
                    disabled={Boolean(incompatible) && rowAction === ROW_ACTIONS.INSTALL}
                    onClick={this.rowActionHandler(rowAction)}
                  >
                    {formatMessage(messages[rowAction])}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }
}

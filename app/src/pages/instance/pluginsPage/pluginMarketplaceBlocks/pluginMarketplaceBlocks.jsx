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

import PropTypes from 'prop-types';
import { defineMessages, useIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { BubblesLoader, SystemMessage } from '@reportportal/ui-kit';
import { PLUGIN_TIERS, toPluginTier, toTrustTier } from 'common/constants/pluginTiers';
import { PluginBadge, BADGE_TONES } from '../pluginBadge';
import { PluginTrustMark } from '../pluginTrustMark';
import { RegistryOfflineAlert } from '../registryOfflineAlert';
import { CatalogueUnavailableAlert } from '../catalogueUnavailableAlert';
import { isMarketplaceTrusted } from '../pluginsCatalog';
import { VersionsTable } from '../versionsTable';
import { FAILED_BOUNDS, isLowSeverityAdvisory } from '../versionsTable/utils';
import { formatPublishDate, withSingleFullStops } from './utils';
import styles from './pluginMarketplaceBlocks.scss';

const cx = classNames.bind(styles);

// The registry's text is free-form and may or may not end a sentence.
const withClosingPunctuation = (text) => {
  const trimmed = (text || '').trim();

  return !trimmed || /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
};

// the message puts its own period after the reason, so one sent by the registry is dropped
const withoutClosingPeriod = (text) => (text || '').trim().replace(/\.+$/, '');

const messages = defineMessages({
  versions: {
    id: 'PluginMarketplaceBlocks.versions',
    defaultMessage: 'Versions',
  },
  installedVersion: {
    id: 'PluginMarketplaceBlocks.installedVersion',
    defaultMessage: 'Installed',
  },
  blockedVersion: {
    id: 'PluginMarketplaceBlocks.blockedVersion',
    defaultMessage: 'Blocked',
  },
  // Not "Roll back": install, update and rollback are one request, and this list is ordered by
  // publish date, which is not version order — so naming a direction would sometimes be a lie.
  useVersion: {
    id: 'PluginMarketplaceBlocks.useVersion',
    defaultMessage: 'Use this version',
  },
  installVersion: {
    id: 'PluginItem.install',
    defaultMessage: 'Install',
  },
  screenshots: {
    id: 'PluginMarketplaceBlocks.screenshots',
    defaultMessage: 'Screenshots',
  },
  screenshotAlt: {
    id: 'PluginMarketplaceBlocks.screenshotAlt',
    defaultMessage: 'Plugin screenshot {index}',
  },
  // No placeholder art and no call to action: the admin has nothing to do here, the author
  // published none.
  noScreenshots: {
    id: 'PluginMarketplaceBlocks.noScreenshots',
    defaultMessage: 'No screenshots for this plugin.',
  },
  // State. Loading (27399:15147), as drawn
  loadingPlugin: {
    id: 'PluginMarketplaceBlocks.loadingPluginDetails',
    defaultMessage: 'Loading plugin details…',
  },
  // State. Advisory (27032:9186): the header names how bad it is, not the severity word
  advisoryRiskHeader: {
    id: 'PluginMarketplaceBlocks.advisoryRiskHeader',
    defaultMessage: 'Security risk',
  },
  advisoryHeader: {
    id: 'PluginMarketplaceBlocks.advisoryHeader',
    defaultMessage: 'Security advisory',
  },
  advisoryReported: {
    id: 'PluginMarketplaceBlocks.advisoryReported',
    defaultMessage: 'Reported {date}.',
  },
  blockedHeader: {
    id: 'PluginMarketplaceBlocks.blockedHeader',
    defaultMessage: 'This version is blocked',
  },
  blockedBody: {
    id: 'PluginMarketplaceBlocks.blockedBody',
    defaultMessage:
      'Blocked on {date}: {reason}. The plugin keeps running, but this version cannot be reinstalled or downgraded to. Only a .jar you already have would let you return to it.',
  },
  installedIncompatibleHeader: {
    id: 'PluginMarketplaceBlocks.installedIncompatibleHeader',
    defaultMessage: "This version doesn't support this ReportPortal release",
  },
  // The bound that failed is service-api's to name (`failedBound`); with none named, the range is
  // quoted as the server sent it. Nothing here reads the range to work the bound out.
  installedIncompatibleBody: {
    id: 'PluginMarketplaceBlocks.installedIncompatibleBody',
    defaultMessage:
      'Version {version} supports ReportPortal {requires}; this instance runs {productVersion}.',
  },
  installedIncompatibleLower: {
    id: 'PluginMarketplaceBlocks.installedIncompatibleLower',
    defaultMessage:
      'Version {version} needs a newer ReportPortal release ({requires}); this instance runs {productVersion}.',
  },
  installedIncompatibleUpper: {
    id: 'PluginMarketplaceBlocks.installedIncompatibleUpper',
    defaultMessage:
      "Version {version} doesn't support ReportPortal {productVersion} yet ({requires}).",
  },
  installedIncompatibleCeiling: {
    id: 'PluginMarketplaceBlocks.installedIncompatibleCeiling',
    defaultMessage:
      'The marketplace operator capped version {version} below ReportPortal {productVersion} ({ceiling}).',
  },
  // A warning, not an error: when ReportPortal outgrows a version, the plugin keeps running
  // (FR-A-04, FR-OP-16), the same honesty as the offline alert.
  installedIncompatibleKeepsRunning: {
    id: 'PluginMarketplaceBlocks.installedIncompatibleKeepsRunning',
    defaultMessage:
      "The plugin keeps running — ReportPortal doesn't switch it off — but it may not work correctly. Install a version that supports this release.",
  },
  installedIncompatibleReason: {
    id: 'PluginMarketplaceBlocks.installedIncompatibleReason',
    defaultMessage: 'Marketplace note: {reason}',
  },
  removedHeader: {
    id: 'PluginMarketplaceBlocks.removedHeader',
    defaultMessage: 'Plugin removed from the marketplace',
  },
  removedBody: {
    id: 'PluginMarketplaceBlocks.removedBody',
    defaultMessage:
      'Removed from the marketplace on {date} following {reason}. The plugin keeps running, but no version can be installed, upgraded or downgraded. From here on, only a .jar you already have can reinstall it.',
  },
  // the same sentence without its reason: the registry does not always give one
  removedBodyNoReason: {
    id: 'PluginMarketplaceBlocks.removedBodyNoReason',
    defaultMessage:
      'Removed from the marketplace on {date}. The plugin keeps running, but no version can be installed, upgraded or downgraded. From here on, only a .jar you already have can reinstall it.',
  },
  // and without its date: an unparseable or missing date would otherwise read "on ."
  removedBodyNoDate: {
    id: 'PluginMarketplaceBlocks.removedBodyNoDate',
    defaultMessage:
      'Removed from the marketplace following {reason}. The plugin keeps running, but no version can be installed, upgraded or downgraded. From here on, only a .jar you already have can reinstall it.',
  },
  removedBodyNoDateNoReason: {
    id: 'PluginMarketplaceBlocks.removedBodyNoDateNoReason',
    defaultMessage:
      'Removed from the marketplace. The plugin keeps running, but no version can be installed, upgraded or downgraded. From here on, only a .jar you already have can reinstall it.',
  },
  // State. Plugin Removed (27032:9224) and Registry Offline (27358:14115): one row, the version
  // running here, because that is all that is known
  removedVersions: {
    id: 'PluginMarketplaceBlocks.removedVersions',
    defaultMessage:
      'The marketplace no longer returns versions for this plugin. Only the version running on' +
      ' this instance is known.',
  },
  offlineVersions: {
    id: 'PluginMarketplaceBlocks.offlineVersions',
    defaultMessage:
      "Can't reach the marketplace, so the version list is unavailable. The plugin keeps running" +
      ' on the version below.',
  },
  // silence would read as "nothing to report", which is a claim this screen cannot make
  unmatchedHeader: {
    id: 'PluginMarketplaceBlocks.unmatchedHeader',
    defaultMessage: 'Uploaded manually',
  },
  // It names the version, because that is the fact the sentence exists to deliver: this is the
  // only one that will ever be known here. And it describes the plugin for what it is rather than
  // for what the registry lacks — hand-installed is provenance, not a verdict on its health.
  unmatchedBody: {
    id: 'PluginMarketplaceBlocks.unmatchedBody',
    defaultMessage:
      'This plugin was installed from a .jar file and has no match in the marketplace, so {version} is the only version known here. Changing its version is possible through uploading another .jar.',
  },
  unmatchedBodyNoVersion: {
    id: 'PluginMarketplaceBlocks.unmatchedBodyNoVersion',
    defaultMessage:
      'This plugin was installed from a .jar file and has no match in the marketplace, so no other version is known here. Changing its version is possible through uploading another .jar.',
  },
  unmatchedVersions: {
    id: 'PluginMarketplaceBlocks.unmatchedVersions',
    defaultMessage:
      "This plugin isn't in the marketplace, so no other versions are listed. Uploading another .jar is the only way to change it.",
  },
  // the same words the catalogue row and the available-plugin page use for the same axis
  premium: {
    id: 'PluginItem.premium',
    defaultMessage: 'Premium',
  },
});

/**
 * Which part of the blocks to render. The installed plugin's page splits them around its
 * integrations (Installed. Integrations Empty, 26918:4368): the alerts above, the versions below,
 * just over the danger zone. Every other page takes them whole.
 */
export const BLOCK_SECTIONS = {
  ALL: 'all',
  ALERTS: 'alerts',
  VERSIONS: 'versions',
};

/**
 * Everything on a plugin's page that comes out of the registry: the three marketplace alerts, the
 * screenshots strip and the version history, whose rows carry the changelog.
 *
 * None of it is rendered unless the registry half of the response can be believed, and that is
 * decided by the same helper the catalogue uses. A block with no data is left out entirely rather
 * than explained, exactly as an empty group is on the catalogue — but the reason there is nothing
 * to show is always given, so a plugin the registry has never heard of does not look like one it
 * has nothing to say about.
 */
export const PluginMarketplaceBlocks = ({
  detail,
  loading = false,
  offline = false,
  failed = false,
  unmatched = false,
  registryHost = null,
  onRetry = () => {},
  installedVersion = null,
  onUseVersion = null,
  showTier = true,
  installing = false,
  productVersion = null,
  installedCompatibility = null,
  versionsLocked = false,
  section = BLOCK_SECTIONS.ALL,
  showScreenshots = true,
}) => {
  const { formatMessage, formatDate } = useIntl();
  const trusted = isMarketplaceTrusted({ offline, failed, unmatched });
  // Both axes, off the registry's own answer for this plugin. While a request is in flight the
  // answer on the store is still the last plugin's, so nothing is read from it until it lands.
  const { access, tier } = (trusted && !loading && detail.plugin) || {};
  const trust = toTrustTier(tier);
  const isPremium = toPluginTier(access) === PLUGIN_TIERS.PREMIUM;
  const { versions, changelog, screenshots, advisory, blocked, removed } = trusted
    ? detail
    : {
        versions: [],
        changelog: null,
        screenshots: [],
        advisory: null,
        blocked: null,
        removed: null,
      };
  const date = (value) => formatPublishDate(formatDate, value);
  const advisoryMode = isLowSeverityAdvisory(advisory) ? 'warning' : 'error';
  const withAlerts = section !== BLOCK_SECTIONS.VERSIONS;
  const withVersions = section !== BLOCK_SECTIONS.ALERTS;
  const showUnmatched = unmatched && !offline && !failed;
  const hasRegistryAlerts = Boolean(
    blocked || removed || advisory || (trusted && installedCompatibility?.compatible === false),
  );
  const hasAlerts =
    (showTier && (trust || isPremium)) ||
    offline ||
    failed ||
    showUnmatched ||
    (!loading && hasRegistryAlerts);
  // the sentence supplies its own full stop
  const removalReason = (removed?.removalReason || '').trim().replace(/[.!?]+$/, '');
  const removalDate = removed ? date(removed.removed) : '';
  let removedBody = removalReason ? messages.removedBody : messages.removedBodyNoReason;
  if (!removalDate) {
    removedBody = removalReason ? messages.removedBodyNoDate : messages.removedBodyNoDateNoReason;
  }
  // with no version list to show, an installed plugin still shows the one version it runs
  const listUnavailable = installedVersion && (offline || removed) && !versions?.length;
  let localOnlyDescription = null;
  if (listUnavailable) {
    localOnlyDescription = formatMessage(
      offline ? messages.offlineVersions : messages.removedVersions,
    );
  }

  // which bound failed, when service-api names it; otherwise the range exactly as it was sent
  const installedIncompatibleBody = () => {
    const values = {
      version: installedVersion || '',
      requires: installedCompatibility?.requires || '',
      ceiling: installedCompatibility?.ceiling || '',
      productVersion: productVersion || '',
    };
    const byBound = {
      [FAILED_BOUNDS.LOWER]: messages.installedIncompatibleLower,
      [FAILED_BOUNDS.UPPER]: messages.installedIncompatibleUpper,
      [FAILED_BOUNDS.CEILING]: messages.installedIncompatibleCeiling,
    };

    return formatMessage(
      byBound[installedCompatibility?.failedBound] || messages.installedIncompatibleBody,
      values,
    );
  };

  // An alerts part with nothing to say is not drawn at all: its margins would still open a gap
  // between the header and the integrations.
  if (!withVersions && !hasAlerts) {
    return null;
  }

  return (
    <div
      className={cx('plugin-marketplace-blocks', `section-${section}`)}
      data-automation-id="pluginMarketplaceBlocks"
      data-section={section}
    >
      {/* What the plugin is, before what has happened to it. An installed plugin's page has a
          header of its own that knows nothing of the registry, so this is the only place its
          tier can be stated; the available-plugin page states it up there and turns this off. */}
      {withAlerts && showTier && (trust || isPremium) && (
        <div className={cx('tier-row')} data-automation-id="pluginDetailTierRow">
          <PluginTrustMark trust={trust} />
          {/* public is the ordinary case and the design gives it no pill of its own */}
          {isPremium && (
            <PluginBadge
              tone={BADGE_TONES.PREMIUM}
              data-automation-id="pluginBadge"
              data-badge={PLUGIN_TIERS.PREMIUM}
            >
              {formatMessage(messages.premium)}
            </PluginBadge>
          )}
        </div>
      )}
      {withAlerts && offline && <RegistryOfflineAlert pluginVersion={installedVersion} />}
      {/* an unmatched plugin is one the catalogue could not place, so that is the request that
          failed; otherwise the failure is this plugin's own detail request */}
      {withAlerts && failed && (
        <CatalogueUnavailableAlert onRetry={onRetry} scope={unmatched ? 'catalogue' : 'plugin'} />
      )}
      {/* offline and failed already say why the registry knows nothing of this plugin */}
      {showUnmatched && (
        <>
          {withAlerts && (
            <div className={cx('alert')} data-automation-id="pluginUnmatchedAlert">
              <SystemMessage mode="info" header={formatMessage(messages.unmatchedHeader)}>
                {installedVersion
                  ? formatMessage(messages.unmatchedBody, { version: installedVersion })
                  : formatMessage(messages.unmatchedBodyNoVersion)}
              </SystemMessage>
            </div>
          )}
          {/* One row, because one version is all that is known. The table is still the table —
              the row expands and says it is the current one — it simply has nothing to offer,
              since changing the version here means uploading another .jar. */}
          {withVersions && installedVersion && (
            <VersionsTable
              versions={[{ version: installedVersion }]}
              installedVersion={installedVersion}
              description={formatMessage(messages.unmatchedVersions)}
              onUseVersion={null}
            />
          )}
        </>
      )}
      {/* No skeletons: this design system has no skeleton pattern and the frame says none should be
          added here. The caption is what tells a reader the empty column is a fetch rather than a
          plugin with nothing on it. */}
      {withVersions && loading && (
        <div className={cx('loader')} role="status" data-automation-id="pluginDetailLoader">
          <BubblesLoader />
          <p className={cx('loader-caption')}>{formatMessage(messages.loadingPlugin)}</p>
        </div>
      )}
      {/* only with something in it: an empty column is still a flex item, and the gap before it
          pushed the integrations down under the offline alert */}
      {!loading && (withVersions || hasRegistryAlerts) && (
        <div className={cx('sections')}>
          {withAlerts && (
            <>
              {/* One rule for every alert (STATUS_SYSTEM): red for a blocked version, a removed
                plugin and a high or critical advisory; yellow for a low or medium advisory and for
                a version this release does not support. Action-blocking first: blocked, removed,
                then the advisory, then the warnings. */}
              {blocked && (
                <div
                  className={cx('alert')}
                  data-automation-id="pluginBlockedAlert"
                  data-tone="error"
                >
                  <SystemMessage mode="error" header={formatMessage(messages.blockedHeader)}>
                    {withSingleFullStops(
                      formatMessage(messages.blockedBody, {
                        date: date(blocked.blockedAt),
                        reason: withoutClosingPeriod(blocked.reason),
                      }),
                    )}
                  </SystemMessage>
                </div>
              )}
              {removed && (
                <div
                  className={cx('alert')}
                  data-automation-id="pluginRemovedAlert"
                  data-tone="error"
                >
                  <SystemMessage mode="error" header={formatMessage(messages.removedHeader)}>
                    {withSingleFullStops(
                      formatMessage(removedBody, { date: removalDate, reason: removalReason }),
                    )}
                  </SystemMessage>
                </div>
              )}
              {advisory && (
                <div
                  className={cx('alert')}
                  data-automation-id="pluginAdvisoryAlert"
                  data-tone={advisoryMode}
                >
                  <SystemMessage
                    mode={advisoryMode}
                    header={formatMessage(
                      advisoryMode === 'warning'
                        ? messages.advisoryHeader
                        : messages.advisoryRiskHeader,
                    )}
                  >
                    {/* the report date is a sentence of its own, so the text before it needs an end */}
                    {advisory.attachedAt ? withClosingPunctuation(advisory.text) : advisory.text}
                    {/* The frame ends with "Fixed in {version}", which the registry does not publish:
                        an advisory says what it is, never which version fixes it. */}
                    {advisory.attachedAt &&
                      ` ${withSingleFullStops(
                        formatMessage(messages.advisoryReported, {
                          date: date(advisory.attachedAt),
                        }),
                      )}`}
                  </SystemMessage>
                </div>
              )}
              {/* only an explicit false: `{}` is a failed registry read, which proves nothing */}
              {trusted && installedCompatibility?.compatible === false && (
                <div
                  className={cx('alert')}
                  data-automation-id="pluginInstalledIncompatibleAlert"
                  data-tone="warning"
                >
                  <SystemMessage
                    mode="warning"
                    header={formatMessage(messages.installedIncompatibleHeader)}
                  >
                    {installedIncompatibleBody()}{' '}
                    {formatMessage(messages.installedIncompatibleKeepsRunning)}
                    {installedCompatibility.ceilingReason && (
                      <>
                        <br />
                        {formatMessage(messages.installedIncompatibleReason, {
                          reason: installedCompatibility.ceilingReason,
                        })}
                      </>
                    )}
                  </SystemMessage>
                </div>
              )}
            </>
          )}
          {/* No "What's new" card: the changelog is read in the versions table, on the row it
              belongs to. */}
          {withVersions && (
            <VersionsTable
              versions={listUnavailable ? [{ version: installedVersion }] : versions}
              installedVersion={installedVersion}
              productVersion={productVersion}
              changelog={changelog}
              onUseVersion={onUseVersion}
              installing={installing}
              removed={Boolean(removed)}
              description={localOnlyDescription}
              locked={versionsLocked}
            />
          )}
          {/* Versions first, then screenshots (Available. Public, 26918:4365). */}
          {/* The block stays when the registry answered and the plugin has none. An absent block
              reads as one still loading; an empty one says the author published no screenshots,
              which is the fact. Untrusted is the other case and keeps its silence: then nothing is
              known about screenshots, and an empty state would be a claim. */}
          {withVersions && showScreenshots && trusted && (
            <section className={cx('block')} data-automation-id="pluginScreenshots">
              <h3 className={cx('block-header')}>{formatMessage(messages.screenshots)}</h3>
              {screenshots.length > 0 ? (
                <div className={cx('screenshot-strip')}>
                  {screenshots.map((url, index) => (
                    <img
                      key={url}
                      className={cx('screenshot')}
                      data-automation-id="pluginScreenshot"
                      src={url}
                      alt={formatMessage(messages.screenshotAlt, { index: index + 1 })}
                    />
                  ))}
                </div>
              ) : (
                <p className={cx('block-empty')} data-automation-id="pluginNoScreenshots">
                  {formatMessage(messages.noScreenshots)}
                </p>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};

PluginMarketplaceBlocks.propTypes = {
  /** An install for this plugin is on its way, so no version may start another. */
  installing: PropTypes.bool,
  /** The release this instance reports, quoted when a version will not run here. */
  productVersion: PropTypes.string,
  /** The verdict on the installed version; only an explicit `compatible: false` shows an alert. */
  installedCompatibility: PropTypes.shape({
    compatible: PropTypes.bool,
    requires: PropTypes.string,
    ceiling: PropTypes.string,
    ceilingReason: PropTypes.string,
    /** Which bound failed — lower, upper or ceiling — when service-api names it. */
    failedBound: PropTypes.string,
  }),
  detail: PropTypes.shape({
    /** The registry's own answer about the plugin, `access` and `tier` among it. */
    plugin: PropTypes.object,
    versions: PropTypes.array,
    changelog: PropTypes.object,
    screenshots: PropTypes.array,
    advisory: PropTypes.object,
    blocked: PropTypes.object,
    removed: PropTypes.object,
  }).isRequired,
  loading: PropTypes.bool,
  offline: PropTypes.bool,
  failed: PropTypes.bool,
  unmatched: PropTypes.bool,
  registryHost: PropTypes.string,
  onRetry: PropTypes.func,
  /** The version running here, labelled rather than offered. Null on the available-plugin page. */
  installedVersion: PropTypes.string,
  /** Makes a version the active one. Null hides the column: nothing is installed to change. */
  onUseVersion: PropTypes.func,
  /** False on a page whose own header already carries the tier, so it is not said twice. */
  showTier: PropTypes.bool,
  /** Every version action shown and disabled — see VersionsTable. */
  versionsLocked: PropTypes.bool,
  /** Which part to render — see BLOCK_SECTIONS. */
  section: PropTypes.oneOf(Object.values(BLOCK_SECTIONS)),
  /** False on the installed page, which no frame draws with a Screenshots block. */
  showScreenshots: PropTypes.bool,
};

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

import React, { useEffect } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { defineMessages, useIntl } from 'react-intl';
import { useDispatch } from 'react-redux';
import { useTracking } from 'react-tracking';
import { Button, ExternalLinkIcon } from '@reportportal/ui-kit';
import { referenceDictionary } from 'common/utils';
import { PluginMetaRow, PluginTierMarks } from '../pluginHeaderMeta';
import { PluginIcon } from 'components/integrations/elements/pluginIcon';
import { PLUGINS_PAGE_EVENTS } from 'components/main/analytics/events';
import { showModalAction } from 'controllers/modal';
import { PLUGIN_TIERS } from 'common/constants/pluginTiers';
import { FEATURES } from 'common/constants/settingsTabs';
import { SERVER_SETTINGS_TAB_PAGE } from 'controllers/pages';
import { PluginMarketplaceBlocks } from '../pluginMarketplaceBlocks';
import { InstallFailureAlert } from '../installFailureAlert';
import { premiumPromoModal } from '../premiumPromo';
import { PluginDocsFooter } from '../pluginDocsFooter';
import styles from './availablePluginDetail.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  // Available. Premium Locked (26918:4366), as drawn
  licenceRequired: {
    id: 'AvailablePluginDetail.licenceRequired',
    defaultMessage: 'This plugin requires a license for installation.',
  },
  learnMore: {
    id: 'AvailablePluginDetail.learnMore',
    defaultMessage: 'Learn More',
  },
  addLicenceKey: {
    id: 'AvailablePluginDetail.addLicenceKey',
    defaultMessage: 'Add License Key',
  },
  discoverPremium: {
    id: 'AvailablePluginDetail.discoverPremium',
    defaultMessage: 'Discover Premium',
  },
  install: {
    id: 'AvailablePluginDetail.install',
    defaultMessage: 'Install',
  },
  installing: {
    id: 'PluginItem.installingState',
    defaultMessage: 'Installing…',
  },
  author: {
    id: 'AvailablePluginDetail.author',
    defaultMessage: 'by {author}',
  },
  noVersionRuns: {
    id: 'AvailablePluginDetail.noVersionRuns',
    defaultMessage: 'No published version runs on ReportPortal {productVersion}.',
  },
  noVersionInstallable: {
    id: 'AvailablePluginDetail.noVersionInstallable',
    defaultMessage: 'No published version can be installed on this instance.',
  },
});

// The test the version rows and the install dialog already apply: a blocked version is refused
// outright, and only an explicit `false` is a refusal of compatibility. An undecided verdict
// arrives as nothing at all and installs, as it does everywhere else; the server still refuses.
const isInstallable = (entry) => !entry.blocked && entry.compatible !== false;

/**
 * A marketplace plugin's page. The header is what service-api merged for the catalogue row; the
 * blocks under it are the registry's own answer for this plugin, and they say nothing at all
 * unless that answer can be believed.
 */
export const AvailablePluginDetail = ({
  plugin,
  detail,
  loading = false,
  offline = false,
  failed = false,
  registryHost = null,
  onInstall = () => {},
  onRetry = () => {},
  installing = false,
  productVersion = null,
  installError = null,
  renderLayout = null,
}) => {
  const { formatMessage } = useIntl();
  const { trackEvent } = useTracking();
  const dispatch = useDispatch();
  const title = plugin.details?.name || plugin.name;
  const isPremium = plugin.tier === PLUGIN_TIERS.PREMIUM;
  // premium alone is not a lock: an instance with a licence installs premium plugins normally
  const isLocked = Boolean(plugin.locked);
  const version = plugin.latestVersion || plugin.details?.version;
  // the registry's, read off the detail response; the row's copy is the same value
  const author = detail?.plugin?.author || plugin.author || null;

  // Only the registry's own answer can say no version fits; until it has landed, and whenever it
  // cannot be believed, the header behaves as it always did and the server has the last word.
  const listedVersions =
    !loading && !offline && !failed && Array.isArray(detail?.versions) ? detail.versions : [];
  const noVersionInstallable =
    !isLocked && listedVersions.length > 0 && !listedVersions.some(isInstallable);
  // While the detail loads, the catalogue row is all there is. When it already says the plugin
  // does not run here, the catalogue's own Install is off, and this one must not offer more.
  const incompatibleWhileLoading = !isLocked && loading && plugin.compatible === false;
  const unavailableReason = () => {
    // compatibility is the cause only when something unblocked was on offer
    const refusedForRelease = listedVersions.some((entry) => !entry.blocked);

    return refusedForRelease && productVersion
      ? formatMessage(messages.noVersionRuns, { productVersion })
      : formatMessage(messages.noVersionInstallable);
  };

  const actionLabel = () => {
    if (isLocked) {
      return messages.discoverPremium;
    }

    return installing ? messages.installing : messages.install;
  };

  useEffect(() => {
    trackEvent(PLUGINS_PAGE_EVENTS.availablePluginDetailPageView(title));
  }, [title, trackEvent]);

  const handleInstall = () => {
    trackEvent(PLUGINS_PAGE_EVENTS.clickInstallAvailablePlugin(title));
    onInstall(plugin);
  };

  const handleDiscoverPremium = () =>
    dispatch(
      showModalAction(premiumPromoModal({ trackEvent, title, contactUrl: plugin.contactUrl })),
    );

  // The same place Manage License goes on an installed premium plugin: the one screen that
  // administers licences (Server Settings → Features).
  const handleAddLicenceKey = () =>
    dispatch({ type: SERVER_SETTINGS_TAB_PAGE, payload: { settingsTab: FEATURES } });

  const actionButton = (
    <Button
      variant="primary"
      adjustWidthOn="content"
      data-automation-id={isLocked ? 'discoverPremiumAction' : 'installAction'}
      className={cx(isLocked ? 'discover-button' : 'install-button')}
      onClick={isLocked ? handleDiscoverPremium : handleInstall}
      // a second press while the first install is still in flight would start a second download
      // of the same plugin; the row in the catalogue has always said so, and this button is the
      // same request made from a different place. With no version that fits, the version rows
      // below are dead, so this is too: the dialog it opens would have nothing to offer.
      disabled={
        !isLocked && (!version || installing || noVersionInstallable || incompatibleWhileLoading)
      }
    >
      {formatMessage(actionLabel())}
    </Button>
  );

  // Available. Premium Locked (26918:4366): Add License Key left of Discover Premium
  const headerActions = isLocked ? (
    <div className={cx('header-actions')}>
      {/* a text button, as drawn: the licence route is secondary to Discover Premium */}
      <Button
        variant="text"
        adjustWidthOn="content"
        data-automation-id="addLicenceKeyAction"
        onClick={handleAddLicenceKey}
      >
        {formatMessage(messages.addLicenceKey)}
      </Button>
      {actionButton}
    </div>
  ) : (
    actionButton
  );

  const header = (
    <>
      {/* Plugin Detail. State. Loading (27399:15147): the frame keeps the header, drawn from the
          catalogue row, while the blocks below wait under the loader. Its SPEC says to hide it;
          the drawn frame wins. */}
      <div className={cx('head')}>
        <PluginIcon className={cx('logo')} pluginData={plugin} alt={title} />
        <div className={cx('content')}>
          <div className={cx('header')}>
            <div className={cx('info')}>
              <div className={cx('title-row')}>
                <h2 className={cx('title')} data-automation-id="pluginDetailTitle">
                  {title}
                </h2>
                {/* both axes by the name, as drawn: who wrote it, then what it costs */}
                <PluginTierMarks trust={plugin.trust} tier={plugin.tier} />
              </div>
              <PluginMetaRow groupType={plugin.groupType} version={version} />
              {/* FR-U-02 names the author among what a detail page shows. Absent, not guessed:
                the registry either named someone or it did not. */}
              {author && (
                <span className={cx('author')} data-automation-id="pluginDetailAuthor">
                  {formatMessage(messages.author, { author })}
                </span>
              )}
              {/* No line claiming a licence covers a premium one: the licence is checked only
                when the artifact is downloaded (ADR-011), so this page cannot know. Only a
                locked plugin — no licence configured here — is told what it takes. */}
              {isPremium && isLocked && (
                <div className={cx('tier-row')} data-automation-id="pluginDetailAccessRow">
                  <span
                    className={cx('tier-description')}
                    data-automation-id="pluginDetailTierDescription"
                  >
                    {formatMessage(messages.licenceRequired)}
                  </span>
                  {/* Available. Premium Locked (26918:4366): "Learn More ↗" after the sentence.
                    The frame names no target; the premium features docs are where the other
                    premium promos send the admin. */}
                  <a
                    className={cx('learn-more')}
                    href={referenceDictionary.rpExplorePremiumFeaturesPlugins}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-automation-id="pluginDetailLearnMore"
                  >
                    {formatMessage(messages.learnMore)}
                    <ExternalLinkIcon />
                  </a>
                </div>
              )}
            </div>
            {/* the reason is written out rather than put in a tooltip: a disabled button takes no
              hover, and the button sits alone, with no row beside it to explain it */}
            {noVersionInstallable ? (
              <div className={cx('install-block')}>
                {actionButton}
                <p
                  className={cx('install-unavailable')}
                  data-automation-id="installUnavailableReason"
                >
                  {unavailableReason()}
                </p>
              </div>
            ) : (
              headerActions
            )}
          </div>
          <p className={cx('description')}>{plugin.description}</p>
        </div>
      </div>
    </>
  );
  const body = (
    <>
      {/* this page states both axes in its own header, so the blocks are told not to */}
      <PluginMarketplaceBlocks
        detail={detail}
        loading={loading}
        offline={offline}
        failed={failed}
        registryHost={registryHost}
        onRetry={onRetry}
        showTier={false}
        installing={installing}
        productVersion={productVersion}
        // locked: every row still offers Install, disabled, as drawn
        onUseVersion={(chosen) => onInstall(plugin, chosen)}
        versionsLocked={isLocked}
      />
      {/* All four Install. Failed. frames are drawn over this page rather than an installed one:
          the install did not happen, so the plugin is still available and the admin is still here.
          At the foot of the content, clear of the blocks above it. */}
      {installError?.registryId === plugin.registryId && (
        <InstallFailureAlert
          pluginName={title}
          version={installError.version || version}
          errorCode={installError.errorCode}
          reason={installError.error}
        />
      )}
      {!loading && (
        <PluginDocsFooter
          name={plugin.name}
          registryId={plugin.registryId}
          // the registry's own link, read only off an answer that can be believed
          homepage={offline || failed ? null : detail?.plugin?.homepage}
        />
      )}
    </>
  );

  // the header and the rest apart, for a page that draws the header in a band of its own
  if (renderLayout) {
    return renderLayout({
      header: <div className={cx('available-plugin-detail')}>{header}</div>,
      body: <div className={cx('available-plugin-detail', 'band-body')}>{body}</div>,
    });
  }

  return (
    <div className={cx('available-plugin-detail')}>
      {header}
      {body}
    </div>
  );
};

AvailablePluginDetail.propTypes = {
  /** Arranges the header and the rest of the page, given as `{ header, body }` — see the plugins
   * page. Omitted, the two follow each other in one column. */
  renderLayout: PropTypes.func,
  installing: PropTypes.bool,
  productVersion: PropTypes.string,
  /** The last install failure the store holds, drawn only when it is this plugin's. */
  installError: PropTypes.shape({
    registryId: PropTypes.string,
    version: PropTypes.string,
    errorCode: PropTypes.number,
    /** the server's own prose, named `error` on the store since the action was written */
    error: PropTypes.string,
  }),
  plugin: PropTypes.shape({
    name: PropTypes.string.isRequired,
    tier: PropTypes.string.isRequired,
    /** The other axis: who stands behind the plugin, or null if the registry named nobody. */
    trust: PropTypes.string,
    description: PropTypes.string,
    author: PropTypes.string,
    latestVersion: PropTypes.string,
    /** The category, named in the line under the title. */
    groupType: PropTypes.string,
    locked: PropTypes.bool,
    /** The catalogue's verdict for this instance; `false` turns Install off while loading. */
    compatible: PropTypes.bool,
    contactUrl: PropTypes.string,
    registryId: PropTypes.string,
    details: PropTypes.shape({
      name: PropTypes.string,
      version: PropTypes.string,
    }),
  }).isRequired,
  detail: PropTypes.object.isRequired,
  loading: PropTypes.bool,
  offline: PropTypes.bool,
  failed: PropTypes.bool,
  registryHost: PropTypes.string,
  onInstall: PropTypes.func,
  onRetry: PropTypes.func,
};

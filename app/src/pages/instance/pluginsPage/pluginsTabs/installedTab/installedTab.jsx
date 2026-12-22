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
import { connect } from 'react-redux';
import track from 'react-tracking';
import { injectIntl, defineMessages } from 'react-intl';
import classNames from 'classnames/bind';
import DOMPurify from 'dompurify';
import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { getPluginsFilter, PLUGIN_FILTER_GROUP_VALUES } from 'common/constants/pluginsFilter';
import { ALL_GROUP_TYPE } from 'common/constants/pluginsGroupTypes';
import {
  updatePluginSuccessAction,
  fetchMarketplaceCatalogueAction,
  installMarketplacePluginAction,
  clearJustInstalledMarketplacePluginAction,
  marketplaceAvailablePluginsSelector,
  marketplaceInstalledPluginsSelector,
  marketplaceCatalogueLoadingSelector,
  marketplaceRegistryHostSelector,
  justInstalledMarketplacePluginSelector,
  marketplaceInstallingPluginsSelector,
  marketplaceInstallErrorSelector,
  isPluginUploadAllowedSelector,
  marketplaceProductVersionSelector,
  globalIntegrationsSelector,
  areGlobalIntegrationsLoadedSelector,
  isMarketplaceRegistryOfflineSelector,
  hasMarketplaceCatalogueFailedSelector,
  fetchMarketplacePluginDetailAction,
  marketplacePluginDetailDataSelector,
  marketplacePluginDetailLoadingSelector,
  isMarketplacePluginDetailOfflineSelector,
  hasMarketplacePluginDetailFailedSelector,
  marketplacePluginDetailRegistryHostSelector,
} from 'controllers/plugins';
import { disablePluginPopupContentSelector } from 'controllers/plugins/uiExtensions';
import { showNotification, NOTIFICATION_TYPES } from 'controllers/notification';
import { PLUGINS_PAGE_EVENTS } from 'components/main/analytics/events';
import { SimpleBreadcrumbs } from 'components/main/simpleBreadcrumbs';
import {
  IntegrationInfoContainer,
  IntegrationSettingsContainer,
} from 'components/integrations/containers';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { arePluginIntegrationsAllowed } from 'components/integrations/utils';
import { showModalAction } from 'controllers/modal';
import { InputDropdown } from 'components/inputs/inputDropdown';
import { PLUGIN_TIERS, toPluginTier } from 'common/constants/pluginTiers';
import { FEATURES } from 'common/constants/settingsTabs';
import { SERVER_SETTINGS_TAB_PAGE } from 'controllers/pages';
import { Button, DownloadIcon, SystemMessage } from '@reportportal/ui-kit';
import {
  INSTALLED_PLUGINS_SUBPAGE,
  INSTALLED_PLUGINS_SETTINGS_SUBPAGE,
  AVAILABLE_PLUGIN_DETAIL_SUBPAGE,
  SUB_PAGES_SEQUENCE,
  DEFAULT_BREADCRUMB,
  AVAILABLE_PLUGIN_DETAIL_BREADCRUMB,
} from './constants';
import styles from './installedTab.scss';
import { PluginsFilter } from '../../pluginsFilter';
import { PluginsPageHeader } from '../../pluginsPageHeader';
import { ActionPanel } from '../../actionPanel';
import { AvailablePluginDetail } from '../../availablePluginDetail';
import {
  PluginsCatalog,
  ROW_ACTIONS,
  getDisplayName,
  isBuiltInPlugin,
  isMarketplaceTrusted,
  isSearchWithoutResults,
  mergeInstalledRows,
} from '../../pluginsCatalog';
import { PluginMarketplaceBlocks, BLOCK_SECTIONS } from '../../pluginMarketplaceBlocks';
import { PluginBadge, BADGE_TONES } from '../../pluginBadge';
import { PluginMetaRow, PluginTierMarks } from '../../pluginHeaderMeta';
import { compareVersions, findOfferedVersion } from '../../versionsTable/utils';
import { PluginDocsFooter } from '../../pluginDocsFooter';
import { premiumPromoModal } from '../../premiumPromo';
import { installPluginModal } from '../../modals/installPluginModal';
import { versionChangeModal } from '../../modals/versionChangeModal';
import { pluginConfirmModal } from '../../modals/pluginConfirmModal';
import { VersionChangeAlert } from '../../versionChangeAlert';

const cx = classNames.bind(styles);

const messages = defineMessages({
  disabledPluginMessage: {
    id: 'PluginItem.disabledPluginMessage',
    defaultMessage: 'Plugin has been disabled',
  },
  enabledPluginMessage: {
    id: 'PluginItem.enabledPluginMessage',
    defaultMessage: 'Plugin has been enabled',
  },
  // Confirm. Disable. Default (27749:13341) and Confirm. Enable. Default (27749:13360), as drawn.
  // Ids of their own: the legacy tab still asks with the older wording under the old ones.
  disablePluginTitle: {
    id: 'PluginItem.disablePluginDialogTitle',
    defaultMessage: 'Disable Plugin',
  },
  disablePluginMessage: {
    id: 'PluginItem.disablePluginDialogMessage',
    defaultMessage:
      '<b>{pluginName}</b> will stop working on this instance. Anything it provides — integrations,'
      + ' notifications, sign-in — stops until it is switched back on. Nothing is deleted.',
  },
  enablePluginTitle: {
    id: 'PluginItem.enablePluginDialogTitle',
    defaultMessage: 'Enable Plugin',
  },
  enablePluginMessage: {
    id: 'PluginItem.enablePluginDialogMessage',
    defaultMessage:
      '<b>{pluginName}</b> will start working on this instance. Anything already configured for it'
      + ' takes effect immediately.',
  },
  // Confirm. Uninstall. Default (27640:17515). The closing sentence is uninstallNote's.
  uninstallPluginTitle: {
    id: 'PluginItem.uninstallPluginDialogTitle',
    defaultMessage: 'Uninstall Plugin',
  },
  uninstallPluginMessage: {
    id: 'PluginItem.uninstallPluginDialogMessage',
    defaultMessage:
      '<b>{pluginName}</b> will be removed from this instance. Access and authorizations granted'
      + ' through it are revoked.',
  },
  installPluginTitle: {
    id: 'PluginItem.installPluginTitle',
    defaultMessage: 'Install Plugin',
  },
  installPluginMessage: {
    id: 'PluginItem.installPluginMessage',
    defaultMessage:
      '<b>{pluginName}</b> will be downloaded from the marketplace and installed on this instance.',
  },
  install: {
    id: 'PluginItem.install',
    defaultMessage: 'Install',
  },
  upgradeVersionTitle: {
    id: 'PluginItem.upgradeVersionTitle',
    defaultMessage: 'Upgrade Version',
  },
  upgradeVersionMessage: {
    id: 'PluginItem.upgradeVersionMessage',
    defaultMessage:
      '<b>{pluginName}</b> will be upgraded to <b>{version}</b>. The instance keeps one version at a time, so the current one will be replaced.',
  },
  upgrade: {
    id: 'PluginItem.upgrade',
    defaultMessage: 'Upgrade',
  },
  // ADR-008. The instance keeps one .jar, and the registry answers 403 for a blocked version, so
  // leaving one is the one version change that cannot be undone. The dialog is where an admin can
  // still stop; afterwards there is nowhere to say it.
  leavingBlockedVersion: {
    id: 'PluginItem.leavingBlockedVersion',
    defaultMessage:
      ' The version you are on now was blocked by the marketplace, so it cannot be installed'
      + ' again — this upgrade is one-way.',
  },
  downgradeVersionTitle: {
    id: 'PluginItem.downgradeVersionTitle',
    defaultMessage: 'Downgrade Version',
  },
  downgradeVersionMessage: {
    id: 'PluginItem.downgradeVersionMessage',
    defaultMessage:
      '<b>{pluginName}</b> will be downgraded to <b>{version}</b>. The instance keeps one version at a time, so the current one will be replaced.',
  },
  downgrade: {
    id: 'PluginItem.downgrade',
    defaultMessage: 'Downgrade',
  },
  upgradeVersion: {
    id: 'PluginItem.upgradeVersionAction',
    defaultMessage: 'Upgrade Version',
  },
  // "Manage", not "View" or "Check": it goes to the place the credentials are edited, and it makes
  // no claim about whether the licence this instance holds is currently good — nothing here can
  // know that.
  manageLicence: {
    id: 'PluginItem.manageLicence',
    defaultMessage: 'Manage License',
  },
  pluginSwitchedOff: {
    id: 'PluginItem.pluginSwitchedOff',
    defaultMessage: 'Plugin is switched off',
  },
  // kept first, lost second — an admin looking at a page full of settings needs to know they are
  // still there before they are told they are not in force
  pluginSwitchedOffBody: {
    id: 'PluginItem.pluginSwitchedOffBody',
    defaultMessage:
      'The configuration below is kept. The plugin does nothing on this instance until it is'
      + ' switched back on.',
  },
  // a plugin that takes no settings has no configuration below to keep
  pluginSwitchedOffNoSettingsBody: {
    id: 'PluginItem.pluginSwitchedOffNoSettingsBody',
    defaultMessage: 'The plugin does nothing on this instance until it is switched back on.',
  },
  // Installed. Integrations Empty (26918:4368)
  pluginNotConfigured: {
    id: 'PluginItem.pluginNotConfigured',
    defaultMessage: 'Plugin is not configured',
  },
  pluginNotConfiguredBody: {
    id: 'PluginItem.pluginNotConfiguredBody',
    defaultMessage:
      'The plugin is installed but does nothing on this instance until an integration is created.',
  },
  uploadedManually: {
    id: 'PluginItem.uploadedManually',
    defaultMessage: 'Uploaded Manually',
  },
  reinstallFromMarketplace: {
    id: 'PluginItem.reinstallFromMarketplace',
    defaultMessage: 'You can install it again from the marketplace at any time.',
  },
  // The default line is simply false for this plugin: an id the registry never published, or one
  // it removed, has no listing to reinstall from. The way back is the .jar, which the admin has or
  // does not.
  reinstallFromJar: {
    id: 'PluginItem.reinstallFromJar',
    defaultMessage: "It isn't in the marketplace — reinstalling it means uploading the .jar again.",
  },
});

// the modal parses its message as markup, so the emphasis has to reach it as a sanitised string
const bold = (chunks) => DOMPurify.sanitize(`<b>${chunks}</b>`);

/**
 * Whether posting this version moves the instance forward from the one it is running.
 *
 * <p>Both dialogs warn that the running version is replaced and only the verb differs, so a pair
 * that cannot be told apart takes the downgrade wording rather than promising an upgrade nobody
 * has established.
 *
 * <p>This asks the comparator the versions table orders rows with, so the verb the dialog uses and
 * the direction the row claimed cannot disagree. It replaces a `semverDiff` call that had to
 * pad every version to three segments first and still answered "downgrade" for anything semver
 * refused to parse.
 */
const isUpgradeFrom = (installedVersion, version) =>
  Boolean(installedVersion) && compareVersions(version, installedVersion) > 0;

/**
 * Whether a version change would strand the admin: the version running now is one the marketplace
 * blocked, so it answers 403 and cannot be installed again. The instance keeps one .jar, so
 * leaving it is one-way (ADR-008).
 *
 * <p>The block is recorded against the installed version specifically, which is what makes this
 * answerable at all — a block somewhere else in the history says nothing about going back.
 */
const isLeavingBlockedVersion = (row) =>
  Boolean(row.marketplace?.blocked) &&
  row.marketplace.blocked.version === (row.details?.version || null);

/**
 * The detail answer describes the plugin's latest version, so its advisory and block are the
 * latest version's. An installed page warns about the version that is running: an advisory on
 * 5.7.0 that 5.8.0 fixes has to show while 5.7.0 runs, and must not show once 5.8.0 does. The
 * catalogue row already carries both for the installed version, so they are taken from there.
 * When the row has nothing (the API could not read them for the row), the running version's own
 * entry in the detail's version list is used, so the alert matches the mark in that list.
 */
const runningVersionEntry = (detail, row) => {
  const running = row.details?.version || null;

  return (running && (detail.versions || []).find((entry) => entry.version === running)) || null;
};

const blockOf = (entry) =>
  entry?.blocked
    ? {
        version: entry.version,
        blockedAt: entry.blockedAt || null,
        reason: entry.blockReason || null,
      }
    : null;

const withRunningVersionState = (detail, row) => {
  if (!detail) {
    return detail;
  }
  const entry = runningVersionEntry(detail, row);

  return {
    ...detail,
    advisory: row.marketplace?.advisory || entry?.advisory || null,
    blocked: row.marketplace?.blocked || blockOf(entry),
  };
};

@injectIntl
@track()
@connect(
  (state) => ({
    disablePluginPopupContent: (pluginName) => disablePluginPopupContentSelector(state, pluginName),
    marketplaceInstalled: marketplaceInstalledPluginsSelector(state),
    availablePlugins: marketplaceAvailablePluginsSelector(state),
    catalogueLoading: marketplaceCatalogueLoadingSelector(state),
    registryOffline: isMarketplaceRegistryOfflineSelector(state),
    catalogueFailed: hasMarketplaceCatalogueFailedSelector(state),
    registryHost: marketplaceRegistryHostSelector(state),
    justInstalledId: justInstalledMarketplacePluginSelector(state),
    installingIds: marketplaceInstallingPluginsSelector(state),
    // which row it failed for is all the row shows; the plugin page shows the whole thing
    installFailedId: marketplaceInstallErrorSelector(state)?.registryId || null,
    installError: marketplaceInstallErrorSelector(state),
    uploadAllowed: isPluginUploadAllowedSelector(state),
    productVersion: marketplaceProductVersionSelector(state),
    // A plugin with no integration set up cannot actually run, and the row is where an admin
    // finds that out. Read from the integrations the app already holds rather than fetched here.
    // While that list is not loaded (or failed to load) the answer is unknown, so null: no plugin
    // is called unconfigured for want of a list.
    configuredPlugins: areGlobalIntegrationsLoadedSelector(state)
      ? globalIntegrationsSelector(state).map((integration) => integration.integrationType?.name)
      : null,
    pluginDetail: marketplacePluginDetailDataSelector(state),
    detailLoading: marketplacePluginDetailLoadingSelector(state),
    detailOffline: isMarketplacePluginDetailOfflineSelector(state),
    detailFailed: hasMarketplacePluginDetailFailedSelector(state),
    detailRegistryHost: marketplacePluginDetailRegistryHostSelector(state),
  }),
  {
    showNotification,
    updatePluginSuccessAction,
    showModalAction,
    fetchMarketplaceCatalogueAction,
    installMarketplacePluginAction,
    clearJustInstalledMarketplacePluginAction,
    fetchMarketplacePluginDetailAction,
    // Manage License is a route, so it dispatches one. redux-first-router turns a page action into
    // navigation, which is why there is no history object here.
    navigateTo: (action) => action,
  },
)
export class InstalledTab extends Component {
  static propTypes = {
    intl: PropTypes.object.isRequired,
    navigateTo: PropTypes.func.isRequired,
    filterItems: PropTypes.array.isRequired,
    showModalAction: PropTypes.func.isRequired,
    tracking: PropTypes.shape({ trackEvent: PropTypes.func }).isRequired,
    plugins: PropTypes.array.isRequired,
    updatePluginSuccessAction: PropTypes.func.isRequired,
    disablePluginPopupContent: PropTypes.func.isRequired,
    marketplaceInstalled: PropTypes.array.isRequired,
    availablePlugins: PropTypes.array.isRequired,
    catalogueLoading: PropTypes.bool.isRequired,
    registryOffline: PropTypes.bool.isRequired,
    catalogueFailed: PropTypes.bool.isRequired,
    fetchMarketplaceCatalogueAction: PropTypes.func.isRequired,
    installMarketplacePluginAction: PropTypes.func.isRequired,
    registryHost: PropTypes.string,
    justInstalledId: PropTypes.string,
    installingIds: PropTypes.arrayOf(PropTypes.string).isRequired,
    installFailedId: PropTypes.string,
    /** The whole failure, which the plugin page needs and a row does not. */
    installError: PropTypes.shape({
      registryId: PropTypes.string,
      error: PropTypes.string,
      errorCode: PropTypes.number,
      version: PropTypes.string,
    }),
    uploadAllowed: PropTypes.bool.isRequired,
    productVersion: PropTypes.string,
    configuredPlugins: PropTypes.arrayOf(PropTypes.string),
    clearJustInstalledMarketplacePluginAction: PropTypes.func.isRequired,
    showNotification: PropTypes.func,
    pluginDetail: PropTypes.object.isRequired,
    detailLoading: PropTypes.bool.isRequired,
    detailOffline: PropTypes.bool.isRequired,
    detailFailed: PropTypes.bool.isRequired,
    fetchMarketplacePluginDetailAction: PropTypes.func.isRequired,
    detailRegistryHost: PropTypes.string,
  };

  static defaultProps = {
    justInstalledId: null,
    installFailedId: null,
    detailRegistryHost: null,
    registryHost: null,
    showNotification: () => {},
  };

  state = {
    activeFilterItem: ALL_GROUP_TYPE,
    searchQuery: '',
    subPage: DEFAULT_BREADCRUMB,
    // the integration type id an upload just created, held only until the refetched list carries it
    uploadedPluginId: null,
  };

  componentDidMount() {
    this.props.fetchMarketplaceCatalogueAction();
  }

  /**
   * Upload. Success (27669:18101): the admin lands on the new plugin's page rather than back on the
   * list. A freshly uploaded plugin does nothing until an integration exists, and its page is where
   * one is created — a list where the only change is a row appearing does not say that.
   *
   * <p>It waits here rather than navigating from the dialog because the plugin is not on the client
   * yet when the upload answers: the refetch the dialog started has to land first. The id is the
   * server's own, from the upload response, so nothing is guessed from a file name.
   */
  componentDidUpdate() {
    this.fetchDetailOnceMatched();

    const { uploadedPluginId } = this.state;
    if (!uploadedPluginId) {
      return;
    }

    const uploaded = this.props.plugins.find((plugin) => plugin.type === uploadedPluginId);
    if (uploaded) {
      this.setState({ uploadedPluginId: null });
      this.installedPluginsSubPageHandler(uploaded);
    }
  }

  // registry id the installed page last fetched detail for
  detailRegistryId = null;

  // A page opened while the registry was offline has no registry id. Once a catalogue retry
  // matches the plugin, fetch its detail.
  fetchDetailOnceMatched = () => {
    const { type, data } = this.state.subPage;
    if (type !== INSTALLED_PLUGINS_SUBPAGE) {
      return;
    }

    const { registryId } = this.currentInstalledRow(data);
    if (registryId && registryId !== this.detailRegistryId) {
      this.detailRegistryId = registryId;
      this.fetchPluginDetail(registryId);
    }
  };

  // Null when the server answered without an id, and then the page stays where it is: landing
  // somewhere wrong is worse than not moving.
  handlePluginUploaded = (integrationTypeId) => {
    if (integrationTypeId) {
      this.setState({ uploadedPluginId: integrationTypeId });
    }
  };

  // The highlight answers one question — where did it go — and only for as long as that question
  // is live. Leaving the page, or narrowing the list to look for something else, is the user
  // saying they have moved on, so the mark goes with them rather than sitting there as a status.
  componentWillUnmount() {
    this.forgetJustInstalled();
  }

  forgetJustInstalled = () => {
    if (this.props.justInstalledId) {
      this.props.clearJustInstalledMarketplacePluginAction();
    }
  };

  onToggleActive = (itemData) => {
    const {
      intl: { formatMessage },
    } = this.props;
    const toggleActive = !itemData.enabled;

    return fetch(URLS.pluginById(itemData.type), {
      method: 'PUT',
      data: {
        enabled: toggleActive,
      },
    }).then(() => {
      const plugin = {
        ...itemData,
        enabled: toggleActive,
      };

      this.props.updatePluginSuccessAction(plugin);
      this.props.showNotification({
        type: NOTIFICATION_TYPES.SUCCESS,
        message: toggleActive
          ? formatMessage(messages.enabledPluginMessage)
          : formatMessage(messages.disabledPluginMessage),
      });
    });
  };

  showEnablePluginModal = (pluginName, callback) => {
    const {
      intl: { formatMessage },
    } = this.props;

    this.props.showModalAction(
      pluginConfirmModal({
        message: formatMessage(messages.enablePluginMessage, { pluginName, b: bold }),
        onConfirm: this.trackedConfirm(PLUGINS_PAGE_EVENTS.clickEnablePlugin(pluginName), callback),
        title: formatMessage(messages.enablePluginTitle),
        confirmText: formatMessage(COMMON_LOCALE_KEYS.ENABLE),
        cancelText: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
      }),
    );
  };

  // the shared dialog sent its confirm event itself; the kit's dialog knows nothing of analytics
  trackedConfirm = (event, callback) => () => {
    this.props.tracking.trackEvent(event);
    callback();
  };

  // The location argument is the older dialog's: the drawn one does not name where the plugin shows.
  showDisablePluginModal = (pluginName, pluginLocation, callback, pluginId = null) => {
    const {
      intl: { formatMessage, locale },
      disablePluginPopupContent,
      plugins,
    } = this.props;

    const plugin = plugins.find((p) => p.name === pluginName);
    const displayName = plugin?.details?.name || plugin?.name || pluginName;
    const manifestLookupName = pluginId || pluginName;

    const customMessageData = disablePluginPopupContent(manifestLookupName);
    const customMessage =
      typeof customMessageData === 'object'
        ? customMessageData?.[locale] || customMessageData?.en
        : customMessageData;

    const message =
      customMessage ||
      formatMessage(messages.disablePluginMessage, { pluginName: displayName, b: bold });

    this.props.showModalAction(
      pluginConfirmModal({
        message,
        onConfirm: this.trackedConfirm(PLUGINS_PAGE_EVENTS.clickDisablePlugin(pluginName), callback),
        danger: true,
        title: formatMessage(messages.disablePluginTitle),
        confirmText: formatMessage(COMMON_LOCALE_KEYS.DISABLE),
        cancelText: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
      }),
    );
  };

  /**
   * Confirm. Uninstall. Default (27640:17515) and Uploaded Manually (27675:18075): the same
   * dialog, with the closing sentence about the way back that only this page can choose.
   */
  showUninstallModal = (data, onConfirm) => {
    const { formatMessage } = this.props.intl;
    const note = this.uninstallNote(data);

    this.props.showModalAction(
      pluginConfirmModal({
        message:
          formatMessage(messages.uninstallPluginMessage, {
            pluginName: getDisplayName(data),
            b: bold,
          }) + (note ? ` ${note}` : ''),
        onConfirm,
        danger: true,
        title: formatMessage(messages.uninstallPluginTitle),
        confirmText: formatMessage(COMMON_LOCALE_KEYS.UNINSTALL),
        cancelText: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
      }),
    );
  };

  /**
   * An install changes what this instance runs, so it may not travel from a click straight to a
   * download. The dialog names no version: an install always takes the one the registry publishes
   * as latest, so there is no choice here to state.
   */
  /**
   * The install dialog the design draws: the same sentence, plus the version it will post. Used
   * wherever the version list is in hand — the plugin's own page and every row of its versions
   * table. A catalogue row has only `latestVersion` and no list to choose from, so it keeps the
   * plain confirmation below.
   */
  showInstallVersionModal = (pluginName, registryId, versions, defaultVersion, callback) => {
    this.props.showModalAction(
      installPluginModal({
        pluginName,
        // the dialog waits on this install rather than closing on confirm, which is what lets the
        // four Install. Failed. frames be drawn with it still open behind the alert
        registryId,
        versions,
        defaultVersion,
        productVersion: this.props.productVersion,
        onInstall: callback,
      }),
    );
  };

  showInstallPluginModal = (pluginName, callback) => {
    const {
      intl: { formatMessage },
    } = this.props;

    this.props.showModalAction({
      id: 'confirmationModal',
      data: {
        message: formatMessage(messages.installPluginMessage, { pluginName, b: bold }),
        onConfirm: callback,
        title: formatMessage(messages.installPluginTitle),
        confirmText: formatMessage(messages.install),
        cancelText: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
      },
    });
  };

  // an upgrade and a rollback are the same request, and the dialog is the only place the two are
  // told apart — which is the whole reason an admin is asked before one of them runs
  /**
   * Not the shared confirmation dialog, which closes the instant it is confirmed. A version change
   * can fail, and closing before the request has said anything leaves the admin on an unchanged
   * page with nothing saying whether it was about to change. This one stays until the install
   * succeeds, and on failure stays while the page explains.
   */
  showVersionChangeModal = (registryId, pluginName, version, upgrade, callback, leavingBlocked) => {
    const {
      intl: { formatMessage },
    } = this.props;
    const message =
      formatMessage(upgrade ? messages.upgradeVersionMessage : messages.downgradeVersionMessage, {
        pluginName,
        version,
        b: bold,
      }) + (leavingBlocked ? formatMessage(messages.leavingBlockedVersion) : '');

    this.props.showModalAction(
      versionChangeModal({
        registryId,
        message,
        onConfirm: callback,
        title: formatMessage(
          upgrade ? messages.upgradeVersionTitle : messages.downgradeVersionTitle,
        ),
        confirmText: formatMessage(upgrade ? messages.upgrade : messages.downgrade),
        cancelText: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
      }),
    );
  };

  showToggleConfirmationModal = (
    isEnabled,
    pluginName,
    callback,
    pluginLocation = 'Project Settings',
    pluginId = null,
  ) => {
    isEnabled
      ? this.showDisablePluginModal(pluginName, pluginLocation, callback, pluginId)
      : this.showEnablePluginModal(pluginName, callback);
  };

  /**
   * The row the page was opened on goes stale the moment the plugin changes version: it holds the
   * version and the registry's verdict from the click. The page reads the same merge the list does,
   * from the current data, and keeps the captured row only when the plugin is no longer listed.
   */
  currentInstalledRow = (captured) => {
    // by name, as mergeInstalledRows does: local plugins carry `type` rather than `id`, and the
    // name survives a version change
    const plugin =
      captured.name != null && this.props.plugins.find(({ name }) => name === captured.name);
    if (!plugin) {
      return captured;
    }
    const { marketplaceInstalled, registryOffline, catalogueFailed, configuredPlugins } = this.props;

    return mergeInstalledRows(
      [plugin],
      marketplaceInstalled,
      isMarketplaceTrusted({ offline: registryOffline, failed: catalogueFailed }),
      configuredPlugins,
    )[0];
  };

  getPageContent = () => {
    const {
      subPage: { type, title },
      activeFilterItem,
    } = this.state;
    const data =
      type === INSTALLED_PLUGINS_SUBPAGE
        ? this.currentInstalledRow(this.state.subPage.data)
        : this.state.subPage.data;
    const { filterItems } = this.props;

    switch (type) {
      case INSTALLED_PLUGINS_SUBPAGE:
        return (
          <>
            {/* What the registry says about this plugin sits below the plugin's own header and
              above its integrations: an alert about a plugin has to appear under the name of the
              plugin it is about, not above the breadcrumb where it reads as the page's. */}
            <IntegrationInfoContainer
              integrationType={data}
              isGlobal
              onToggleActive={this.onToggleActive}
              onItemClick={this.installedPluginsSettingsSubPageHandler}
              showToggleConfirmationModal={this.showToggleConfirmationModal}
              confirmUninstall={(onConfirm) => this.showUninstallModal(data, onConfirm)}
              removePluginSuccessCallback={this.goToMainPageHandler}
              events={PLUGINS_PAGE_EVENTS}
              // Installed. Integrations Empty (26918:4368): alerts, integrations, then versions,
              // then the danger zone
              beforeUninstall={this.renderMarketplaceBlocks(data, BLOCK_SECTIONS.VERSIONS)}
              describeGlobalIntegrations
              fullWidth
              afterInfoSection={
                <>
                  {/* first in the body, above everything it is describing */}
                  {this.renderDisabledNotice(data)}
                  {this.renderMarketplaceBlocks(data, BLOCK_SECTIONS.ALERTS)}
                  {/* after what the registry says (blocked, removed, advisory), just above the
                      integrations it is about */}
                  {this.renderNotConfiguredNotice(data)}
                  {/* last in the alerts above the integrations: the failure is about this plugin,
                      so it stays with the plugin's other alerts rather than by the versions */}
                  {this.renderVersionChangeAlert(data)}
                </>
              }
              title={getDisplayName(data)}
              leadingAction={this.renderManageLicence(data)}
              headerAction={this.renderUpgradeAction(data)}
              asideActions
              afterTitle={this.renderTitleMarks(data)}
              meta={
                <PluginMetaRow groupType={data.groupType} version={data.details?.version} installed />
              }
              uninstallNote={this.uninstallNote(data)}
              checkConnections
              coreUninstallAsText
              keepConfigurationWhenDisabled
              renderLayout={({ header, body }) =>
                this.renderDetailLayout(
                  header,
                  <>
                    {body}
                    <PluginDocsFooter
                      name={data.name}
                      registryId={data.registryId}
                      homepage={this.loadedDetailFor(data)?.plugin?.homepage}
                    />
                  </>,
                )
              }
            />
          </>
        );
      case INSTALLED_PLUGINS_SETTINGS_SUBPAGE:
        return (
          <IntegrationSettingsContainer
            data={data}
            title={title}
            isGlobal
            goToPreviousPage={this.goToCachedSubPageHandler}
          />
        );
      case AVAILABLE_PLUGIN_DETAIL_SUBPAGE:
        return (
          <AvailablePluginDetail
            key={data.name}
            plugin={data}
            detail={this.props.pluginDetail}
            loading={this.props.detailLoading}
            offline={this.props.detailOffline}
            failed={this.props.detailFailed}
            registryHost={this.props.detailRegistryHost}
            onInstall={this.handleInstallFromDetail}
            onRetry={this.refetchPluginDetail}
            installing={this.props.installingIds.includes(data.registryId)}
            productVersion={this.props.productVersion}
            installError={this.props.installError}
            renderLayout={({ header, body }) => this.renderDetailLayout(header, body)}
          />
        );
      default: {
        const {
          plugins,
          marketplaceInstalled,
          availablePlugins,
          catalogueLoading,
          registryOffline,
          catalogueFailed,
          registryHost,
        } = this.props;
        // Catalog. List. No Search Results draws no Categories row: the zero state stands alone,
        // and clearing the query in the header brings the chips back
        const showCategories = !isSearchWithoutResults({
          installedPlugins: plugins,
          marketplaceInstalled,
          availablePlugins,
          loading: catalogueLoading,
          offline: registryOffline,
          failed: catalogueFailed,
          configuredPlugins: this.props.configuredPlugins,
          activeCategory: activeFilterItem,
          query: this.state.searchQuery,
        });

        return (
          <div className={cx('plugins-content-wrapper')}>
            {/* The chips head the content column on their own line; search and the upload
                control are in the page header above. */}
            {showCategories && (
              <div className={cx('plugins-header')}>
                <PluginsFilter
                  filterItems={filterItems}
                  activeItem={activeFilterItem}
                  onFilterChange={this.handleFilterChange}
                />
              </div>
            )}
            <div className={cx('plugins-content')}>
              {showCategories && this.renderFilterMobileBlock()}
              <PluginsCatalog
                installedPlugins={plugins}
                marketplaceInstalled={marketplaceInstalled}
                availablePlugins={availablePlugins}
                loading={catalogueLoading}
                offline={registryOffline}
                failed={catalogueFailed}
                registryHost={registryHost}
                activeCategory={activeFilterItem}
                query={this.state.searchQuery}
                onRetry={this.refetchCatalogue}
                onRowAction={this.handleRowAction}
                onInstalledItemClick={this.installedPluginsSubPageHandler}
                onAvailableItemClick={this.availablePluginDetailSubPageHandler}
                justInstalledId={this.props.justInstalledId}
                installingIds={this.props.installingIds}
                installFailedId={this.props.installFailedId}
                productVersion={this.props.productVersion}
                configuredPlugins={this.props.configuredPlugins}
              />
            </div>
          </div>
        );
      }
    }
  };

  getBreadcrumbs = () => {
    const { subPage } = this.state;

    if (subPage.type === AVAILABLE_PLUGIN_DETAIL_SUBPAGE) {
      return [AVAILABLE_PLUGIN_DETAIL_BREADCRUMB, subPage];
    }

    const breadcrumbs = [DEFAULT_BREADCRUMB];

    SUB_PAGES_SEQUENCE.some((pageType) => {
      const cachedPage = this.subPagesCache[pageType];
      const isLastPage = pageType === subPage.type;
      breadcrumbs.push(isLastPage ? subPage : cachedPage);

      return isLastPage;
    });
    return breadcrumbs;
  };

  // Formatted here rather than handed over as an element: an option label is text, and the
  // kit's Dropdown — where this is headed — declares `label: string`.
  generateOptions = () =>
    getPluginsFilter(this.props.filterItems).map((item) => ({
      label: this.props.intl.formatMessage(item.message),
      value: item.value,
    }));

  goToMainPageHandler = () => this.changeSubPage(DEFAULT_BREADCRUMB);

  goToCachedSubPageHandler = () =>
    this.changeSubPage(this.subPagesCache[INSTALLED_PLUGINS_SUBPAGE]);

  changeSubPage = (subPage) => {
    this.subPagesCache[subPage.type] = subPage;
    this.setState({ subPage });
  };

  subPagesCache = {};

  // the chip and the query are both server-side filters; ALL and INSTALLED are synthetic
  // chips this endpoint knows nothing about, so they narrow nothing remotely
  catalogueParams = ({
    query = this.state.searchQuery,
    category = this.state.activeFilterItem,
  }) => ({
    q: query.trim() || null,
    category: PLUGIN_FILTER_GROUP_VALUES.includes(category) ? category : null,
  });

  refetchCatalogue = () => this.props.fetchMarketplaceCatalogueAction(this.catalogueParams({}));

  handleFilterChange = (value) => {
    if (value !== this.state.activeFilterItem) {
      this.forgetJustInstalled();
      this.setState({
        activeFilterItem: value,
      });
      this.props.fetchMarketplaceCatalogueAction(this.catalogueParams({ category: value }));
    }
  };

  // the field stays responsive while the request waits: only the request is debounced
  handleQueryChange = (searchQuery) => {
    this.forgetJustInstalled();
    this.setState({ searchQuery });
    this.props.fetchMarketplaceCatalogueAction({
      ...this.catalogueParams({ query: searchQuery }),
      debounced: true,
    });
  };

  // install, update and rollback are the same request: make this version the active one
  handleRowAction = (action, row) => {
    if (action === ROW_ACTIONS.INSTALL) {
      this.showInstallPluginModal(getDisplayName(row), () =>
        this.props.installMarketplacePluginAction(row.registryId, row.latestVersion),
      );
    } else if (action === ROW_ACTIONS.UPDATE) {
      this.showVersionChangeModal(
        row.registryId,
        getDisplayName(row),
        row.updateAvailable,
        true,
        () => this.props.installMarketplacePluginAction(row.registryId, row.updateAvailable),
        isLeavingBlockedVersion(row),
      );
    } else if (action === ROW_ACTIONS.DISCOVER_PREMIUM) {
      // the same modal the plugin page opens, built in the same place, so one button cannot
      // start meaning two things again
      this.props.showModalAction(
        premiumPromoModal({
          trackEvent: this.props.tracking.trackEvent,
          title: getDisplayName(row),
          contactUrl: row.contactUrl,
        }),
      );
    }
  };

  installedPluginsSettingsSubPageHandler = (pageData, pageTitle) =>
    this.changeSubPage({
      type: INSTALLED_PLUGINS_SETTINGS_SUBPAGE,
      data: pageData,
      title: pageTitle,
    });

  // a plugin with no registry id was never asked about, so the reason nothing can be shown is
  // the catalogue's — the registry was down, the catalogue failed, or it matched no entry
  /**
   * The failure of a version change, reported on the page rather than in the dialog that asked for
   * it: the operation was about the plugin, and unlike a toast this outlives the moment — an admin
   * who looked away while a download ran comes back to a page that still explains itself.
   */
  renderVersionChangeAlert = (data) => {
    const failure = this.props.installError;
    if (!failure || failure.registryId !== data.registryId) {
      return null;
    }

    return (
      <VersionChangeAlert
        pluginName={getDisplayName(data)}
        installedVersion={data.details?.version || ''}
        errorCode={failure.errorCode}
        reason={failure.error}
      />
    );
  };

  /**
   * Upgrade, in the header, beside the on/off switch.
   *
   * <p>There is no "update available" banner in the design and this is why: an available upgrade is
   * information, not a warning, so it earns an action rather than an alert. The action targets the
   * newest *compatible* version, which is the same one the versions table opens and names in an advisory hint (the newest
   * compatible row above the installed one, not necessarily the top row) —
   * service-api decides that: when the newest build does not run here it offers the newest older
   * one that does, or no `updateAvailable` at all, so the button is absent in exactly the cases
   * where pressing it would fail.
   */
  /**
   * Provenance, beside the name: this plugin came from a .jar rather than from the marketplace.
   *
   * <p>It is deliberately quiet. It is not a trust tier — no such tier exists — and it is not a
   * warning either: hand-installed is a fact about where the plugin came from, not a claim about
   * whether it is healthy. The registry being unreachable produces the same empty block for a
   * different reason, so this is drawn only when the registry answered and had nothing for this id.
   */
  /**
   * What the uninstall dialog says about getting the plugin back, which is not the same sentence
   * for every plugin. A marketplace plugin can be reinstalled whenever; one that was uploaded by
   * hand comes back only if the admin still holds the .jar.
   *
   * <p>Only while the id is unmatched — once the registry publishes it, the plugin is an ordinary
   * marketplace plugin and the ordinary sentence is true again. With the registry unreachable
   * neither claim can be made, so nothing is added.
   */
  uninstallNote = (data) => {
    const { formatMessage } = this.props.intl;
    if (this.props.registryOffline || this.props.catalogueFailed) {
      return undefined;
    }

    // a plugin the registry removed has no listing to reinstall from either (every version is 410).
    // The block's presence is the signal: its `removed` field is the removal timestamp, not a flag.
    const listed = Boolean(data.registryId) && !data.marketplace?.removed;

    return formatMessage(listed ? messages.reinstallFromMarketplace : messages.reinstallFromJar);
  };

  renderProvenance = (data) => {
    // A bundled plugin is also absent from the registry index, and "not in the index" was the whole
    // test — so Email Server, which ships with ReportPortal and was never uploaded by anyone, was
    // being labelled as hand-installed. Provenance is a statement about where the plugin came from,
    // and that one is simply false.
    const unmatched = !data.registryId && !isBuiltInPlugin(data);
    if (!unmatched || this.props.registryOffline || this.props.catalogueFailed) {
      return null;
    }

    return (
      <PluginBadge tone={BADGE_TONES.NEUTRAL} data-automation-id="uploadedManuallyBadge">
        {this.props.intl.formatMessage(messages.uploadedManually)}
      </PluginBadge>
    );
  };

  // Both axes and the provenance badge by the name, as drawn (Installed. Premium, Uploaded
  // Manually). The trust and access tiers are the catalogue row's, which drops them whenever the
  // registry half cannot be believed, and keeps the Official seal of a plugin bundled with
  // ReportPortal (Installed. Core).
  renderTitleMarks = (data) => (
    <>
      <PluginTierMarks trust={data.trust} tier={data.tier} />
      {this.renderProvenance(data)}
    </>
  );

  /**
   * The registry's answer for this plugin, or null while it is loading, when it could not be
   * believed, or when what is on the store is still another plugin's.
   */
  loadedDetailFor = (data) => {
    const { pluginDetail, detailLoading, detailOffline, detailFailed } = this.props;
    if (
      !data.registryId ||
      detailLoading ||
      detailOffline ||
      detailFailed ||
      // the answer names the plugin it is about; the store may still hold the last one's
      pluginDetail?.plugin?.id !== data.registryId
    ) {
      return null;
    }

    return pluginDetail;
  };

  renderUpgradeAction = (data) => {
    // Only a newer version that runs here and is not blocked is an upgrade (BA D5): the version
    // list is the one place that says so for every version, so the button waits for it and is
    // absent when it has nothing to offer — never live "into nowhere".
    const detail = this.loadedDetailFor(data);
    const version =
      detail && !detail.removed
        ? findOfferedVersion(detail.versions, data.details?.version || null)
        : null;
    if (!version) {
      return null;
    }

    return (
      <Button
        variant="primary"
        adjustWidthOn="content"
        icon={<DownloadIcon />}
        data-automation-id="upgradeVersionAction"
        data-version={version}
        disabled={this.props.installingIds.includes(data.registryId)}
        onClick={() =>
          this.showVersionChangeModal(
            data.registryId,
            getDisplayName(data),
            version,
            true,
            () => this.props.installMarketplacePluginAction(data.registryId, version),
            isLeavingBlockedVersion(data),
          )
        }
      >
        {this.props.intl.formatMessage(messages.upgradeVersion)}
      </Button>
    );
  };

  /**
   * Manage License, on an installed premium plugin, left of the enable toggle.
   *
   * <p>A route rather than a state: always offered, claiming nothing about the licence. It cannot
   * claim anything — under ADR-011 the key is checked at artifact download and nowhere else, so the
   * instance never learns whether the one it holds still works. That is also why no licence-expiry
   * action exists anywhere in this design.
   *
   * <p>It navigates; it does not open a dialog. The plugin page does not administer licences, and
   * there is one place that does. Outline rather than primary, because a navigation should not
   * carry the weight of a bordered button sitting next to the toggle.
   */
  renderManageLicence = (data) => {
    if (toPluginTier(data.marketplace?.access) !== PLUGIN_TIERS.PREMIUM) {
      return null;
    }

    return (
      <Button
        variant="ghost"
        adjustWidthOn="content"
        data-automation-id="manageLicenceAction"
        onClick={() =>
          this.props.navigateTo({
            type: SERVER_SETTINGS_TAB_PAGE,
            payload: { settingsTab: FEATURES },
          })
        }
      >
        {this.props.intl.formatMessage(messages.manageLicence)}
      </Button>
    );
  };

  /**
   * Plugin Detail. Installed. Disabled (27360:14619).
   *
   * <p>Names what is kept before what is lost, per D-06: the configuration below survives, and what
   * stops is the plugin doing anything. Switching off is not uninstalling, and an admin returning
   * to a page full of settings that are not in force needs the second sentence before they read the
   * first block.
   *
   * <p>Info rather than warning. Nothing is wrong — somebody switched it off on purpose, and the
   * state is one press from being undone by the toggle in the header above.
   *
   * <p>No date: the frame's "switched off on {date}" tooltip is ITERATION 2 in its own spec, for
   * want of a reliable source, and there is still no field carrying it.
   */
  renderDisabledNotice = (data) => {
    if (data.enabled !== false) {
      return null;
    }

    const { formatMessage } = this.props.intl;

    // The tone rides on the wrapper as well as the message, the way the version-change alert
    // carries its error code: it is the part a reader is meant to take from this, and the kit's own
    // element is not addressable from outside.
    return (
      <div
        className={cx('disabled-notice')}
        data-automation-id="pluginDisabledNotice"
        data-tone="info"
      >
        <SystemMessage mode="info" header={formatMessage(messages.pluginSwitchedOff)}>
          {formatMessage(
            arePluginIntegrationsAllowed(data.pluginType, data.details?.metadata)
              ? messages.pluginSwitchedOffBody
              : messages.pluginSwitchedOffNoSettingsBody,
          )}
        </SystemMessage>
      </div>
    );
  };

  /**
   * Installed. Integrations Empty (26918:4368): a plugin that takes integrations and has none does
   * nothing yet. `configured` is the catalogue row's own verdict, left undefined for a plugin that
   * takes no integrations, so only an explicit false raises this.
   *
   * <p>Not on a plugin that is switched off: the switched-off notice already says it does nothing,
   * and two notices for one fact read as two problems.
   */
  renderNotConfiguredNotice = (data) => {
    if (data.configured !== false || data.enabled === false) {
      return null;
    }

    const { formatMessage } = this.props.intl;

    return (
      <div
        className={cx('not-configured-notice')}
        data-automation-id="pluginNotConfiguredNotice"
        data-tone="warning"
      >
        <SystemMessage mode="warning" header={formatMessage(messages.pluginNotConfigured)}>
          {formatMessage(messages.pluginNotConfiguredBody)}
        </SystemMessage>
      </div>
    );
  };

  renderMarketplaceBlocks = (data, section) => {
    // Installed. Core (27032:9148): a bundled plugin has no registry versions, so upgrade and
    // downgrade do not apply to it and the block is left out by decision rather than for want of
    // data. Without this it fell through to the hand-installed case and was told it could be
    // changed "through uploading another .jar", which is not how a bundled plugin is replaced.
    if (isBuiltInPlugin(data)) {
      return null;
    }

    const unmatched = !data.registryId;

    return (
      <PluginMarketplaceBlocks
        detail={withRunningVersionState(this.props.pluginDetail, data)}
        loading={!unmatched && this.props.detailLoading}
        offline={unmatched ? this.props.registryOffline : this.props.detailOffline}
        failed={unmatched ? this.props.catalogueFailed : this.props.detailFailed}
        unmatched={unmatched}
        registryHost={unmatched ? this.props.registryHost : this.props.detailRegistryHost}
        onRetry={unmatched ? this.refetchCatalogue : this.refetchPluginDetail}
        // the header states both tiers by the name, so the blocks do not say them again
        showTier={false}
        installedVersion={data.details?.version || null}
        installing={this.props.installingIds.includes(data.registryId)}
        productVersion={this.props.productVersion}
        installedCompatibility={data.installedCompatibility || null}
        section={section}
        showScreenshots={false}
        onUseVersion={(version) =>
          this.showVersionChangeModal(
            data.registryId,
            getDisplayName(data),
            version,
            isUpgradeFrom(data.details?.version, version),
            () => this.props.installMarketplacePluginAction(data.registryId, version),
            isLeavingBlockedVersion(data),
          )
        }
      />
    );
  };

  // a plugin the registry could not be asked about has no page of registry content to fetch
  fetchPluginDetail = (registryId) => {
    if (registryId) {
      this.props.fetchMarketplacePluginDetailAction(registryId);
    }
  };

  refetchPluginDetail = () => {
    const { type, data } = this.state.subPage;
    const row = type === INSTALLED_PLUGINS_SUBPAGE ? this.currentInstalledRow(data) : data;
    this.fetchPluginDetail(row?.registryId);
  };

  // the page has the registry's version list in hand, so the header offers the choice the design
  // asks for; with no list to offer it falls back to the plain confirmation and the latest build
  handleInstallFromDetail = (row, version = null) => {
    const versions = this.props.pluginDetail?.versions || [];
    const install = (chosen) =>
      this.props.installMarketplacePluginAction(row.registryId, chosen || row.latestVersion);

    if (versions.length === 0) {
      this.showInstallPluginModal(getDisplayName(row), () => install(null));

      return;
    }

    this.showInstallVersionModal(
      getDisplayName(row),
      row.registryId,
      versions,
      version || row.latestVersion,
      install,
    );
  };

  installedPluginsSubPageHandler = (pageData) => {
    this.detailRegistryId = pageData.registryId || null;
    this.fetchPluginDetail(pageData.registryId);

    return this.changeSubPage({
      type: INSTALLED_PLUGINS_SUBPAGE,
      data: pageData,
      title: getDisplayName(pageData),
    });
  };

  availablePluginDetailSubPageHandler = (pageData) => {
    this.fetchPluginDetail(pageData.registryId);

    return this.changeSubPage({
      type: AVAILABLE_PLUGIN_DETAIL_SUBPAGE,
      data: pageData,
      title: getDisplayName(pageData),
    });
  };

  renderFilterMobileBlock = () => (
    <div className={cx('plugins-filter-mobile')}>
      {/* Still the legacy dropdown. The kit's Dropdown is the component this should be, but it
          calls downshift's getMenuProps only inside its `opened &&` branch, and downshift
          requires that getter on every render — so mounting it closed throws
          "You forgot to call the getMenuProps getter function". Verified in isolation, with
          nothing of ours in the tree. Fixed upstream in the ui-kit; swap this the release after
          that lands. */}
      <InputDropdown
        options={this.generateOptions()}
        value={this.state.activeFilterItem}
        onChange={this.handleFilterChange}
      />
    </div>
  );

  /**
   * Plugin Detail. Installed (27032:9186 and the other installed frames): a white band the width of
   * the page with the breadcrumb, the plugin's header and its actions on the right edge, and the
   * rest of the page under it in the grey content column. The band takes the place of the
   * "Plugins" page header, which no detail frame draws.
   */
  hasHeaderBand = (type) =>
    type === INSTALLED_PLUGINS_SUBPAGE || type === AVAILABLE_PLUGIN_DETAIL_SUBPAGE;

  renderBreadcrumbs = () => (
    <SimpleBreadcrumbs descriptors={this.getBreadcrumbs()} onClickItem={this.changeSubPage} />
  );

  renderDetailLayout = (header, body) => (
    <>
      <div className={cx('detail-header')} data-automation-id="pluginDetailHeader">
        {this.renderBreadcrumbs()}
        {header}
      </div>
      <div className={cx('plugins-wrapper')} data-automation-id="pluginDetailBody">
        <div className={cx('plugins-sub-content-wrapper', 'band-body')}>{body}</div>
      </div>
    </>
  );

  render() {
    const { subPage } = this.state;
    const isList = !subPage.type;

    if (this.hasHeaderBand(subPage.type)) {
      return <div className={cx('plugins-page')}>{this.getPageContent()}</div>;
    }

    return (
      <div className={cx('plugins-page')}>
        <PluginsPageHeader
          query={this.state.searchQuery}
          onQueryChange={this.handleQueryChange}
          showSearch={isList}
          actions={
            // Absent, not disabled. The capability is switched off by environment, which is not a
            // permission error and must not be shown as one.
            isList && this.props.uploadAllowed ? (
              <ActionPanel onUploaded={this.handlePluginUploaded} />
            ) : null
          }
        />
        <div className={cx('plugins-wrapper')}>
          <div className={cx('plugins-sub-content-wrapper')}>
            {subPage.type && this.renderBreadcrumbs()}
            {this.getPageContent()}
          </div>
        </div>
      </div>
    );
  }
}

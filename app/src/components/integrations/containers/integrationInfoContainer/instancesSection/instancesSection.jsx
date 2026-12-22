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
import React, { Component, Fragment } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { defineMessages, injectIntl } from 'react-intl';
import { connect } from 'react-redux';
import track from 'react-tracking';
import DOMPurify from 'dompurify';
import PlusIcon from 'common/img/plus-button-inline.svg';
import { canUpdateSettings } from 'common/utils/permissions';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { userRolesType } from 'common/constants/projectRoles';
import { userRolesSelector } from 'controllers/pages';
import {
  removePluginAction,
  addIntegrationAction,
  removeProjectIntegrationsByTypeAction,
  enabledPluginSelector,
  pluginByNameSelector,
} from 'controllers/plugins';
import { showModalAction } from 'controllers/modal';
import { PLUGINS_PAGE_EVENTS } from 'components/main/analytics/events';
import { GhostButton } from 'components/buttons/ghostButton';
import { BigButton } from 'components/buttons/bigButton';
import {
  arePluginIntegrationsAllowed,
  isIntegrationSupportsMultipleInstances,
  isPluginBuiltin,
  isConnectionTestSupported,
  isEditableWhilePluginOff,
} from 'components/integrations/utils';
import { getTestIntegrationConnection } from 'controllers/plugins/utils';
import { LDAP } from 'common/constants/pluginNames';
import { AUTHORIZATION_GROUP_TYPE } from 'common/constants/pluginsGroupTypes';
import { applyIntegrationFormPrepare } from 'components/integrations/integrationFormPrepareMap';
import { INTEGRATIONS_FORM_FIELDS_COMPONENTS_MAP } from 'components/integrations/formFieldComponentsMap';
import { INTEGRATIONS_SETTINGS_COMPONENTS_MAP } from 'components/integrations/settingsComponentsMap';
import { InstancesList } from './instancesList';
import styles from './instancesSection.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  projectIntegrations: {
    id: 'InstancesSection.projectIntegrations',
    defaultMessage: 'Project integrations',
  },
  globalIntegrations: {
    id: 'InstancesSection.globalIntegrations',
    defaultMessage: 'Global integrations',
  },
  projectIntegration: {
    id: 'InstancesSection.projectIntegration',
    defaultMessage: 'Project integration',
  },
  globalIntegration: {
    id: 'InstancesSection.globalIntegration',
    defaultMessage: 'Global integration',
  },
  resetToGlobalSettingsTitle: {
    id: 'InstancesSection.resetToGlobalSettingsTitle',
    defaultMessage: 'Reset to Global Settings',
  },
  unlinkAndSetupManuallyTitle: {
    id: 'InstancesSection.unlinkAndSetupManuallyTitle',
    defaultMessage: 'Unlink & Setup Manually',
  },
  resetToGlobalSettingsDescription: {
    id: 'InstancesSection.resetToGlobalSettingsDescription',
    defaultMessage: 'Activate the global settings. All custom integrations will be removed.',
  },
  unlinkAndSetupManuallyDescription: {
    id: 'InstancesSection.unlinkAndSetupManuallyDescription',
    defaultMessage:
      'Unlink the current project from the global settings and configure your own integration. You always can reset to the global settings.',
  },
  globalIntegrationsDisabledHint: {
    id: 'InstancesSection.globalIntegrationsDisabledHint',
    defaultMessage: 'Global settings are inactive due to the manual project configuration.',
  },
  // "Create", not "Add": the same verb the modal's own title uses, so the button and the dialog it
  // opens name one action.
  addIntegrationButtonTitle: {
    id: 'InstancesSection.addIntegrationButtonTitle',
    defaultMessage: 'Create Integration',
  },
  // "yet" is the whole point of the sentence — one empty state serves a plugin that will end up
  // holding one integration and a plugin that will hold many, because with none configured there
  // is nothing to tell the two apart.
  noGlobalIntegrationMessage: {
    id: 'InstancesSection.noGlobalIntegrationMessage',
    defaultMessage: 'No integrations configured yet',
  },
  enablePluginToEdit: {
    id: 'InstancesSection.enablePluginToEdit',
    defaultMessage: 'Switch the plugin on to add or change integrations.',
  },
  allGlobalIntegrations: {
    id: 'InstancesSection.allGlobalIntegrations',
    defaultMessage: 'All global {pluginName} integrations',
  },
  uninstallPluginConfirmation: {
    id: 'InstancesSection.uninstallPluginConfirmation',
    defaultMessage: 'Are you sure you want to uninstall <b>{pluginName}</b> plugin?',
  },
  // Installed. Integrations Empty / List (26918:4368, 26918:4369) and Single Config (26918:4370)
  globalIntegrationsMultipleDescription: {
    id: 'InstancesSection.globalIntegrationsMultipleDescription',
    defaultMessage:
      'Created at the instance level and applied to all projects, unless organization or'
      + ' project-specific configurations are set.',
  },
  globalIntegrationsSingleDescription: {
    id: 'InstancesSection.globalIntegrationsSingleDescription',
    defaultMessage:
      'One configuration per instance, applied to every project unless a project defines its own.',
  },
  // Installed. No Configuration (27360:14585): a plugin with nothing to set up says so, rather than
  // leaving an empty gap that reads as a page still loading
  noConfigurationTitle: {
    id: 'InstancesSection.noConfigurationTitle',
    defaultMessage: 'Configuration',
  },
  noConfigurationMessage: {
    id: 'InstancesSection.noConfigurationMessage',
    defaultMessage:
      'This plugin has no settings. It starts working as soon as it is installed and enabled.',
  },
  uninstallPluginTitle: {
    id: 'InstancesSection.uninstallPluginTitle',
    defaultMessage: 'Uninstall plugin',
  },
  uninstallPluginNote: {
    id: 'InstancesSection.uninstallPluginNote',
    defaultMessage:
      'Remove this plugin from the instance and revoke all access and authorizations.',
  },
  // States the fact rather than the refusal: a bundled plugin is part of the instance, so there is
  // nothing here that could be removed and nothing the admin should go looking for elsewhere.
  // Plugin Detail. Installed. Core (27032:9148), as drawn
  uninstallCoreNote: {
    id: 'InstancesSection.uninstallCoreNote',
    defaultMessage:
      'This plugin is part of the ReportPortal core and cannot be uninstalled. You can switch it'
      + ' off instead.',
  },
  uninstallBuiltinHint: {
    id: 'InstancesSection.uninstallBuiltinHint',
    defaultMessage: 'Bundled with ReportPortal — it was not installed and cannot be uninstalled',
  },
  uninstallBuiltinNote: {
    id: 'InstancesSection.uninstallBuiltinNote',
    defaultMessage:
      'This plugin ships with ReportPortal and is part of the instance, so it cannot be removed.' +
      ' Switch it off above if you do not want it used.',
  },
});

@connect(
  (state, ownProps) => ({
    userRoles: userRolesSelector(state),
    isEnabled: enabledPluginSelector(state, ownProps.instanceType),
    editableWhileOff: isEditableWhilePluginOff(
      ownProps.instanceType,
      pluginByNameSelector(state, ownProps.instanceType)?.groupType,
    ),
  }),
  {
    showModalAction,
    removeProjectIntegrationsByTypeAction,
    addIntegrationAction,
    removePluginAction,
  },
)
@injectIntl
@track()
export class InstancesSection extends Component {
  static propTypes = {
    /** Closing sentence of the uninstall dialog — what the way back is, which only the caller
     * knows. Omitted, the dialog asks and says no more. */
    uninstallNote: PropTypes.string,
    /** Test each global integration's connection on open and badge the card with the result. */
    checkConnections: PropTypes.bool,
    /** A bundled plugin gets the explanation only — no Uninstall button, disabled or not. */
    coreUninstallAsText: PropTypes.bool,
    keepConfigurationWhenDisabled: PropTypes.bool,
    intl: PropTypes.object.isRequired,
    instanceType: PropTypes.string.isRequired,
    pluginType: PropTypes.string.isRequired,
    /** The plugin's group, e.g. AUTH: an authorization plugin has no project or organization scope. */
    groupType: PropTypes.string,
    onItemClick: PropTypes.func.isRequired,
    removePluginSuccessCallback: PropTypes.func.isRequired,
    showModalAction: PropTypes.func.isRequired,
    /** Rendered between the integrations and the danger zone — the plugins page puts its
     * versions there. */
    beforeUninstall: PropTypes.node,
    /** The plugins page's copy for the global block: always "Global integrations", with a line
     * under it saying where they apply, and a "Configuration" note for a plugin that takes none. */
    describeGlobalIntegrations: PropTypes.bool,
    /** The plugins page's body column (26918:4364): from its left edge and its whole 820px,
     * without the gutter that clears the header's logo. Other pages keep the indented column. */
    fullWidth: PropTypes.bool,
    /** Called with the uninstall to run once confirmed, in place of the shared dialog: a caller
     * that draws its own question. Omitted, the shared dialog asks as before. */
    confirmUninstall: PropTypes.func,
    removeProjectIntegrationsByTypeAction: PropTypes.func.isRequired,
    addIntegrationAction: PropTypes.func.isRequired,
    removePluginAction: PropTypes.func.isRequired,
    userRoles: userRolesType,
    userRole: PropTypes.string.isRequired,
    isEnabled: PropTypes.bool.isRequired,
    /** The server saves this plugin's integrations while it is off; see isEditableWhilePluginOff. */
    editableWhileOff: PropTypes.bool,
    tracking: PropTypes.shape({
      trackEvent: PropTypes.func,
      getTrackingData: PropTypes.func,
    }).isRequired,
    pluginDetails: PropTypes.object,
    projectIntegrations: PropTypes.array,
    globalIntegrations: PropTypes.array,
    isGlobal: PropTypes.bool,
    title: PropTypes.string,
    pluginId: PropTypes.number,
    events: PropTypes.object,
  };

  static defaultProps = {
    checkConnections: false,
    coreUninstallAsText: false,
    keepConfigurationWhenDisabled: false,
    editableWhileOff: false,
    pluginDetails: {},
    projectIntegrations: [],
    globalIntegrations: [],
    isGlobal: false,
    title: '',
    pluginId: null,
    events: {},
    userRoles: {},
    beforeUninstall: null,
    describeGlobalIntegrations: false,
    fullWidth: false,
    groupType: null,
    confirmUninstall: null,
  };

  constructor(props) {
    super(props);
    const { instanceType, pluginDetails } = props;
    this.multiple =
      isIntegrationSupportsMultipleInstances(instanceType) || pluginDetails?.metadata?.multiple;
    this.builtin = isPluginBuiltin(instanceType);
    // The instance-level form of the request the integration settings page sends: no project or
    // organization, so the server checks the caller as an administrator.
    this.testConnection =
      props.checkConnections &&
      props.isGlobal &&
      isConnectionTestSupported(instanceType)
        ? getTestIntegrationConnection({ pluginName: instanceType, context: {} })
        : null;
  }

  uninstallNoteMessage = () => {
    if (!this.builtin) {
      return messages.uninstallPluginNote;
    }

    return this.props.coreUninstallAsText ? messages.uninstallCoreNote : messages.uninstallBuiltinNote;
  };

  // the plugins page's own wording for the global block, opted into by its caller
  describesGlobal = () => this.props.isGlobal && this.props.describeGlobalIntegrations;

  // Both lines under "Global integrations" speak of project and organization settings that win
  // over the global ones. Authorization plugins (LDAP, SAML, GitHub) have no such scope, so for
  // them there is no line at all rather than a promise the product does not keep.
  globalDescription = () => {
    if (!this.describesGlobal() || this.props.groupType === AUTHORIZATION_GROUP_TYPE) {
      return null;
    }

    return this.props.intl.formatMessage(
      this.multiple
        ? messages.globalIntegrationsMultipleDescription
        : messages.globalIntegrationsSingleDescription,
    );
  };

  removePlugin = () => {
    const { pluginId, removePluginSuccessCallback, instanceType } = this.props;
    this.props.removePluginAction(pluginId, removePluginSuccessCallback, instanceType);
  };

  removeProjectIntegrations = () =>
    this.props.removeProjectIntegrationsByTypeAction(this.props.instanceType);

  navigateToNewIntegration = (data) =>
    this.props.onItemClick(
      {
        ...data,
        isNew: true,
      },
      data.name,
    );

  createIntegration = (formData, metaData) => {
    const { isGlobal, instanceType, pluginDetails } = this.props;
    const updatedFormData = applyIntegrationFormPrepare(instanceType, formData);
    const data = {
      enabled: true,
      integrationParameters: updatedFormData,
      name: updatedFormData.integrationName || pluginDetails.name,
    };

    this.props.addIntegrationAction(
      data,
      isGlobal,
      instanceType,
      this.navigateToNewIntegration,
      metaData,
    );
  };

  removePluginClickHandler = () => {
    const {
      intl: { formatMessage },
      instanceType,
      pluginDetails,
      confirmUninstall,
      tracking,
    } = this.props;
    if (confirmUninstall) {
      confirmUninstall(() => {
        tracking.trackEvent(PLUGINS_PAGE_EVENTS.clickConfirmUninstallPlugin(instanceType));
        this.removePlugin();
      });

      return;
    }
    this.props.showModalAction({
      id: 'confirmationModal',
      data: {
        // The closing sentence is the caller's, because only it knows where this plugin came
        // from and therefore what the way back is. Absent, the dialog asks and says no more.
        message:
          formatMessage(messages.uninstallPluginConfirmation, {
            pluginName: pluginDetails.name || instanceType,
            b: (chunks) => DOMPurify.sanitize(`<b>${chunks}</b>`),
          }) + (this.props.uninstallNote ? ` ${this.props.uninstallNote}` : ''),
        onConfirm: this.removePlugin,
        title: formatMessage(messages.uninstallPluginTitle),
        confirmText: formatMessage(COMMON_LOCALE_KEYS.UNINSTALL),
        cancelText: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
        dangerConfirm: true,
        eventsInfo: {
          confirmBtn: PLUGINS_PAGE_EVENTS.clickConfirmUninstallPlugin(instanceType),
        },
      },
    });
  };

  returnToGlobalSettingsClickHandler = () => {
    const {
      intl: { formatMessage },
    } = this.props;

    this.props.showModalAction({
      id: 'confirmationModal',
      data: {
        message: formatMessage(messages.resetToGlobalSettingsDescription),
        onConfirm: this.removeProjectIntegrations,
        title: formatMessage(messages.resetToGlobalSettingsTitle),
        confirmText: formatMessage(COMMON_LOCALE_KEYS.CONFIRM),
        cancelText: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
        dangerConfirm: true,
      },
    });
  };

  showAddIntegrationModal = () => {
    const { instanceType, pluginDetails, isGlobal } = this.props;

    const isLdap = instanceType === LDAP;

    this.props.showModalAction({
      id: isLdap ? 'addLdapIntegrationModal' : 'addIntegrationModal',
      data: {
        onConfirm: this.createIntegration,
        instanceType,
        isGlobal,
        customProps: {
          pluginDetails,
        },
      },
    });
  };

  addIntegrationClickHandler = () => {
    const { instanceType, tracking, events } = this.props;

    tracking.trackEvent(events.integrationAddClickEvent(instanceType));
    this.showAddIntegrationModal();
  };

  unlinkAndSetupManuallyClickHandler = () => {
    this.showAddIntegrationModal();
  };

  render() {
    const {
      intl: { formatMessage },
      onItemClick,
      projectIntegrations,
      globalIntegrations,
      userRoles,
      isGlobal,
      pluginDetails: { metadata },
      pluginType,
      isEnabled,
      coreUninstallAsText,
      keepConfigurationWhenDisabled,
      instanceType,
      editableWhileOff,
    } = this.props;
    const isProjectIntegrationsExists = !!projectIntegrations.length;
    const disabled = !canUpdateSettings(userRoles);
    const globalIntegrationMessage = this.multiple
      ? messages.globalIntegrations
      : messages.globalIntegration;
    const isIntegrationsAllowed = arePluginIntegrationsAllowed(pluginType, metadata);
    // Installed. Disabled (27360:14619): switching a plugin off is not uninstalling it, so where the
    // caller asks for it the configuration stays readable and editable. No connection is checked
    // while the plugin is off: Connected would assert a live check that is not happening.
    const showIntegrations = isIntegrationsAllowed && (isEnabled || keepConfigurationWhenDisabled);
    const switchedOff = !isEnabled && keepConfigurationWhenDisabled;
    // While the plugin is off, a new integration is offered only where the server can save it
    // (see isEditableWhilePluginOff) and where its form does not come from the plugin itself — a
    // UI extension's form is loaded only while the plugin is on. A card opens where its settings
    // page is built in: read only, unless the server can save it, and deleting still works.
    const editableNow = !switchedOff || editableWhileOff;
    const canCreate =
      editableNow &&
      (!switchedOff || Boolean(INTEGRATIONS_FORM_FIELDS_COMPONENTS_MAP[instanceType]));
    const canOpen = !switchedOff || Boolean(INTEGRATIONS_SETTINGS_COMPONENTS_MAP[instanceType]);

    return (
      <div className={cx('instances-section', { 'full-width': this.props.fullWidth })}>
        {showIntegrations && (
          <Fragment>
            {isProjectIntegrationsExists && !isGlobal && (
              <Fragment>
                <InstancesList
                  blocked={disabled}
                  title={formatMessage(
                    this.multiple ? messages.projectIntegrations : messages.projectIntegration,
                  )}
                  items={projectIntegrations}
                  onItemClick={onItemClick}
                  isGlobal={isGlobal}
                />
                {this.multiple && !disabled && (
                  <div className={cx('add-integration-button')}>
                    <GhostButton icon={PlusIcon} onClick={this.addIntegrationClickHandler}>
                      {formatMessage(messages.addIntegrationButtonTitle)}
                    </GhostButton>
                  </div>
                )}
              </Fragment>
            )}
            <InstancesList
              blocked={!isGlobal}
              title={
                this.describesGlobal()
                  ? formatMessage(messages.globalIntegrations)
                  : formatMessage(
                      isGlobal && this.multiple
                        ? messages.allGlobalIntegrations
                        : globalIntegrationMessage,
                      {
                        pluginName: this.props.title,
                      },
                    )
              }
              description={this.globalDescription()}
              items={globalIntegrations}
              onItemClick={canOpen ? onItemClick : null}
              testConnection={isEnabled ? this.testConnection : undefined}
              switchedOff={switchedOff}
              {...(isGlobal
                ? {}
                : {
                    disabled: isProjectIntegrationsExists,
                    disabledHint: formatMessage(messages.globalIntegrationsDisabledHint),
                  })}
            />
            {!globalIntegrations.length && (
              <p className={cx('no-items-message')}>
                {formatMessage(messages.noGlobalIntegrationMessage)}
              </p>
            )}
            {!editableNow && isGlobal && (
              <p className={cx('switched-off-hint')} data-automation-id="enablePluginToEditHint">
                {formatMessage(messages.enablePluginToEdit)}
              </p>
            )}
            {(this.multiple || !globalIntegrations.length) &&
              !disabled &&
              isGlobal &&
              canCreate && (
                <div className={cx('add-integration-button')}>
                  <GhostButton icon={PlusIcon} onClick={this.addIntegrationClickHandler}>
                    {formatMessage(messages.addIntegrationButtonTitle)}
                  </GhostButton>
                </div>
              )}
          </Fragment>
        )}
        {!isIntegrationsAllowed && this.describesGlobal() && (
          <div className={cx('no-configuration')} data-automation-id="noConfiguration">
            <h3 className={cx('no-configuration-title')}>
              {formatMessage(messages.noConfigurationTitle)}
            </h3>
            <p className={cx('no-configuration-message')}>
              {formatMessage(messages.noConfigurationMessage)}
            </p>
          </div>
        )}
        {/* no wrapper of its own: the block brings its own spacing, and draws nothing when it has
            nothing to show */}
        {this.props.beforeUninstall}
        {/* Installed. Core (27032:9148): a bundled plugin cannot be uninstalled, and the block
            stays so an admin looking for the control learns why. Where the caller asks for it, the
            reason is the text alone, as drawn — no button, disabled or otherwise, no tooltip.
            Otherwise the older form: a disabled action carrying the reason as its tooltip. */}
        {isGlobal && (
          <Fragment>
            <h3 className={cx('uninstall-plugin-title')}>
              {formatMessage(messages.uninstallPluginTitle)}
            </h3>
            <p className={cx('uninstall-plugin-note')} data-automation-id="uninstallPluginNote">
              {formatMessage(this.uninstallNoteMessage())}
            </p>
            {!(this.builtin && coreUninstallAsText) && (
              <BigButton
                className={cx('uninstall-plugin-button')}
                color={'tomato'}
                roundedCorners
                disabled={this.builtin}
                title={this.builtin ? formatMessage(messages.uninstallBuiltinHint) : undefined}
                data-automation-id="uninstallPluginButton"
                onClick={this.builtin ? undefined : this.removePluginClickHandler}
              >
                {formatMessage(COMMON_LOCALE_KEYS.UNINSTALL)}
              </BigButton>
            )}
          </Fragment>
        )}
        {!disabled && !isGlobal && (
          <div className={cx('settings-action-block')}>
            <GhostButton
              onClick={
                isProjectIntegrationsExists
                  ? this.returnToGlobalSettingsClickHandler
                  : this.unlinkAndSetupManuallyClickHandler
              }
            >
              {formatMessage(
                isProjectIntegrationsExists
                  ? messages.resetToGlobalSettingsTitle
                  : messages.unlinkAndSetupManuallyTitle,
              )}
            </GhostButton>
            <p className={cx('action-description')}>
              {formatMessage(
                isProjectIntegrationsExists
                  ? messages.resetToGlobalSettingsDescription
                  : messages.unlinkAndSetupManuallyDescription,
              )}
            </p>
          </div>
        )}
      </div>
    );
  }
}

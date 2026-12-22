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
import { connect } from 'react-redux';
import {
  namedProjectIntegrationsSelector,
  namedGlobalIntegrationsSelector,
} from 'controllers/plugins';
import { getInstalledPluginDescription } from '../../pluginDescription';
import { InfoSection } from './infoSection';
import { InstancesSection } from './instancesSection';

@connect((state, ownProps) => {
  const projectIntegrations =
    namedProjectIntegrationsSelector(state)[ownProps.integrationType.name] || [];
  const globalIntegrations =
    namedGlobalIntegrationsSelector(state)[ownProps.integrationType.name] || [];
  return {
    projectIntegrations,
    globalIntegrations,
  };
})
export class IntegrationInfoContainer extends Component {
  static propTypes = {
    onItemClick: PropTypes.func.isRequired,
    integrationType: PropTypes.object.isRequired,
    showToggleConfirmationModal: PropTypes.func.isRequired,
    /** Asks before uninstalling, in place of the shared dialog — see InstancesSection. */
    confirmUninstall: PropTypes.func,
    projectIntegrations: PropTypes.array.isRequired,
    globalIntegrations: PropTypes.array.isRequired,
    onToggleActive: PropTypes.func,
    removePluginSuccessCallback: PropTypes.func,
    isGlobal: PropTypes.bool,
    events: PropTypes.object,
    /** Rendered between the plugin header and its integrations — see the plugins page. */
    afterInfoSection: PropTypes.node,
    /** Rendered between the integrations and the danger zone — see the plugins page. */
    beforeUninstall: PropTypes.node,
    /** The plugins page's copy for the global integrations block — see InstancesSection. */
    describeGlobalIntegrations: PropTypes.bool,
    /** The integrations take the page's whole body column — see InstancesSection. */
    fullWidth: PropTypes.bool,
    /** Arranges the plugin's header and the rest of its page, given as `{ header, body }`, for a
     * caller that draws the header apart from the body — see the plugins page. Omitted, the two
     * follow each other as before. */
    renderLayout: PropTypes.func,
    /** An action in the header itself, beside the on/off switch. */
    headerAction: PropTypes.node,
    /** An action left of the on/off switch, in the right-aligned header group. */
    leadingAction: PropTypes.node,
    /** The switch and the header actions on the right of the header — see InfoSection. */
    asideActions: PropTypes.bool,
    /** A mark beside the plugin's name in the header. */
    afterTitle: PropTypes.node,
    /** The line under the name, in place of the bare version. */
    meta: PropTypes.node,
    /** Closing sentence of the uninstall dialog — see the plugins page. */
    uninstallNote: PropTypes.string,
    /** Overrides the heading, for a caller that knows a better name than the local one. */
    title: PropTypes.string,
    /** Badge each global integration with the result of a connection test run on open. */
    checkConnections: PropTypes.bool,
    /** A bundled plugin's uninstall block is its explanation alone, with no button. */
    coreUninstallAsText: PropTypes.bool,
    keepConfigurationWhenDisabled: PropTypes.bool,
  };

  static defaultProps = {
    onToggleActive: () => {},
    confirmUninstall: null,
    removePluginSuccessCallback: () => {},
    isGlobal: false,
    events: {},
    afterInfoSection: null,
    renderLayout: null,
    title: null,
    checkConnections: false,
    coreUninstallAsText: false,
    keepConfigurationWhenDisabled: false,
  };

  render() {
    const {
      integrationType: { name, details = {}, type, pluginType },
      integrationType,
      projectIntegrations,
      globalIntegrations,
      onItemClick,
      removePluginSuccessCallback,
      onToggleActive,
      isGlobal,
      showToggleConfirmationModal,
      events,
      afterInfoSection,
      title,
      renderLayout,
    } = this.props;
    const pluginTitle = title || details.name || name;

    const header = (
      <Fragment>
        <InfoSection
          description={getInstalledPluginDescription(integrationType)}
          title={pluginTitle}
          data={integrationType}
          onToggleActive={onToggleActive}
          showToggleConfirmationModal={showToggleConfirmationModal}
          isGlobal={isGlobal}
          pluginDetails={details}
          headerAction={this.props.headerAction}
          leadingAction={this.props.leadingAction}
          asideActions={this.props.asideActions}
          afterTitle={this.props.afterTitle}
          meta={this.props.meta}
        />
      </Fragment>
    );
    const body = (
      <Fragment>
        {afterInfoSection}
        <InstancesSection
          pluginDetails={details}
          globalIntegrations={globalIntegrations}
          projectIntegrations={projectIntegrations}
          onItemClick={onItemClick}
          confirmUninstall={this.props.confirmUninstall}
          removePluginSuccessCallback={removePluginSuccessCallback}
          beforeUninstall={this.props.beforeUninstall}
          describeGlobalIntegrations={this.props.describeGlobalIntegrations}
          fullWidth={this.props.fullWidth}
          pluginId={type}
          instanceType={name}
          pluginType={pluginType}
          groupType={integrationType.groupType}
          isGlobal={isGlobal}
          title={pluginTitle}
          events={events}
          uninstallNote={this.props.uninstallNote}
          checkConnections={this.props.checkConnections}
          coreUninstallAsText={this.props.coreUninstallAsText}
          keepConfigurationWhenDisabled={this.props.keepConfigurationWhenDisabled}
        />
      </Fragment>
    );

    if (renderLayout) {
      return renderLayout({ header, body });
    }

    return (
      <Fragment>
        {header}
        {body}
      </Fragment>
    );
  }
}

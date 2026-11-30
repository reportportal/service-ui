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
import classNames from 'classnames/bind';
import { connect } from 'react-redux';
import { FormattedMessage, defineMessages } from 'react-intl';
import { SystemMessage } from '@reportportal/ui-kit';
import { updateIntegrationAction } from 'controllers/plugins';
import { uiExtensionIntegrationSettingsSelector } from 'controllers/plugins/uiExtensions/selectors';
import { INTEGRATIONS_SETTINGS_COMPONENTS_MAP } from 'components/integrations/settingsComponentsMap';
import { ExtensionLoader, extensionType } from 'components/extensionLoader';
import { applyIntegrationFormPrepare } from 'components/integrations/integrationFormPrepareMap';
import styles from './integrationSettingsContainer.scss';

const cx = classNames.bind(styles);

// The same descriptor the create path shows for a plugin with no settings UI, so the two say the
// same thing and share the existing translations.
const messages = defineMessages({
  formNotAvailable: {
    id: 'AddIntegrationModal.formNotAvailable',
    defaultMessage:
      'Configuration form is not available for this plugin. Install or update a plugin UI extension that provides integration fields.',
  },
});

@connect(
  (state) => ({
    settingsExtensions: uiExtensionIntegrationSettingsSelector(state),
  }),
  {
    updateIntegrationAction,
  },
)
export class IntegrationSettingsContainer extends Component {
  static propTypes = {
    goToPreviousPage: PropTypes.func.isRequired,
    updateIntegrationAction: PropTypes.func.isRequired,
    settingsExtensions: PropTypes.arrayOf(extensionType),
    data: PropTypes.object,
    isGlobal: PropTypes.bool,
  };

  static defaultProps = {
    settingsExtensions: [],
    data: {},
    isGlobal: false,
  };

  state = {
    updatedParameters: {},
  };

  updateIntegration = (formData, onConfirm, metaData) => {
    const {
      data: {
        integrationType: { name: pluginName },
        id,
      },
      isGlobal,
    } = this.props;
    // The same parameters the form was given, so a second save in this session compares against
    // what the first one stored rather than what was loaded.
    const updatedFormData = applyIntegrationFormPrepare(pluginName, formData, {
      ...this.props.data.integrationParameters,
      ...this.state.updatedParameters.integrationParameters,
    });
    const data = {
      enabled: true,
      integrationParameters: updatedFormData,
    };

    if (updatedFormData.integrationName) {
      data.name = updatedFormData.integrationName;
    }

    this.props.updateIntegrationAction(
      data,
      isGlobal,
      id,
      pluginName,
      (normalizedData) => {
        this.setState({
          updatedParameters: normalizedData,
        });
        onConfirm();
      },
      metaData,
    );
  };

  render() {
    const { data, goToPreviousPage, isGlobal, settingsExtensions } = this.props;
    const { updatedParameters } = this.state;
    const instanceType = data.integrationType.name;
    const integrationSettingsExtension = settingsExtensions.find(
      (ext) => ext.pluginName === instanceType,
    );
    const IntegrationSettingsComponent =
      INTEGRATIONS_SETTINGS_COMPONENTS_MAP[instanceType] ||
      (integrationSettingsExtension && ExtensionLoader);

    const updatedData = {
      ...data,
      name: updatedParameters.name || data.name,
      integrationParameters: {
        ...data.integrationParameters,
        ...updatedParameters.integrationParameters,
      },
    };

    return (
      <div className={cx('integration-settings-container')}>
        {IntegrationSettingsComponent ? (
          <IntegrationSettingsComponent
            data={updatedData}
            onUpdate={this.updateIntegration}
            goToPreviousPage={goToPreviousPage}
            isGlobal={isGlobal}
            extension={integrationSettingsExtension}
            withPreloader
            silentOnError={false}
          />
        ) : (
          <SystemMessage mode="info">
            <FormattedMessage {...messages.formNotAvailable} />
          </SystemMessage>
        )}
      </div>
    );
  }
}

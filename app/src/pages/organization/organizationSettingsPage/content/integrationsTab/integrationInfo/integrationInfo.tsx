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

import { useState, useEffect, useMemo, type ComponentType } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { redirect } from 'redux-first-router';
import { useIntl } from 'react-intl';
import { useTracking } from 'react-tracking';

import {
  updatePagePropertiesAction,
  ORGANIZATION_SETTINGS_TAB_PAGE,
  urlOrganizationSlugSelector,
} from 'controllers/pages';
import { uiExtensionIntegrationSettingsSelector } from 'controllers/plugins/uiExtensions/selectors';
import { showModalAction } from 'controllers/modal';
import {
  addIntegrationAction,
  updateIntegrationAction,
  namedGlobalIntegrationsSelector,
  namedOrganizationIntegrationsSelector,
  removeOrganizationIntegrationsByTypeAction,
  type Plugin,
  type PluginDetails,
} from 'controllers/plugins';
import {
  getTestIntegrationConnection,
  isLimitedIntegrationPlugin,
} from 'controllers/plugins/utils';
import { ExtensionLoader } from 'components/extensionLoader';
import { INTEGRATIONS_SETTINGS_COMPONENTS_MAP } from 'components/integrations/settingsComponentsMap';
import { EmptyStatePage } from 'pages/inside/common/emptyStatePage';
import { INTEGRATIONS } from 'common/constants/settingsTabs';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { combineNameAndEmailToFrom, createClassnames } from 'common/utils';
import { applyIntegrationFormPrepare } from 'components/integrations/integrationFormPrepareMap';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { IntegrationHeader } from 'pages/inside/common/integrations/integrationHeader/integrationHeader';
import { AvailableIntegrations } from 'pages/inside/common/integrations/availableIntegrations';
import { messages } from 'pages/inside/common/integrations/messages';
import type { IntegrationItem, NamedIntegrations } from 'pages/inside/common/integrations/types';
import DeleteIntegrationModal from 'components/integrations/modals/deleteIntegrationModal/deleteIntegrationModal';
import AddIntegrationModal from 'components/integrations/modals/addIntegrationModal/addIntegrationModal';
import { activeOrganizationIdSelector } from 'controllers/organization';
import { ORGANIZATION_SETTINGS_INTEGRATION } from 'components/main/analytics/events/ga4Events/organizationsPageEvents';

import styles from './integrationInfo.scss';
import { EMAIL } from 'common/constants/pluginNames';

const cx = createClassnames(styles);

type IntegrationInfoItem = IntegrationItem & {
  blocked?: boolean;
  isGlobal?: boolean;
  isOrganizational?: boolean;
};

interface Extension {
  pluginName: string;
  [key: string]: unknown;
}

interface IntegrationSettingsViewProps {
  data: IntegrationItem;
  onUpdate: (
    formData: Record<string, unknown>,
    onConfirm: () => void,
    metaData: Record<string, unknown>,
  ) => void;
  goToPreviousPage: () => void;
  onRemoveConfirm?: () => void;
  extension?: Extension;
  withPreloader?: boolean;
  silentOnError?: boolean;
  isGlobal?: boolean;
  isOrganizational?: boolean;
}

export interface IntegrationInfoProps {
  plugin: Plugin;
  integrationId?: string;
}

export const IntegrationInfo = ({ plugin, integrationId = '' }: IntegrationInfoProps) => {
  const { formatMessage } = useIntl();
  const { trackEvent } = useTracking();
  const dispatch = useDispatch();
  const pluginName = plugin.name;
  const details: Partial<PluginDetails> = plugin.details ?? {};
  const analyticsPluginName = plugin.details?.name || pluginName;
  const [integrationInfo, setIntegrationInfo] = useState<Partial<IntegrationInfoItem>>({});
  const [updatedParameters, setUpdatedParameters] = useState<Partial<IntegrationInfoItem>>({});
  const settingsExtensions = useSelector(uiExtensionIntegrationSettingsSelector) as Extension[];
  const { canUpdateOrganizationSettings } = useUserPermissions();
  const globalIntegrations: NamedIntegrations = useSelector(namedGlobalIntegrationsSelector);
  const organizationIntegrations: NamedIntegrations = useSelector(
    namedOrganizationIntegrationsSelector,
  );
  const organizationSlug = useSelector(urlOrganizationSlugSelector);
  const organizationId = useSelector(activeOrganizationIdSelector);

  const availableGlobalIntegrations = useMemo(
    () => globalIntegrations[pluginName] || [],
    [globalIntegrations, pluginName],
  );
  const availableOrganizationIntegrations = useMemo(
    () => organizationIntegrations[pluginName] || [],
    [organizationIntegrations, pluginName],
  );
  const isAtLeastOneIntegrationAvailable =
    availableGlobalIntegrations.length > 0 || availableOrganizationIntegrations.length > 0;

  const isOrganizationIntegrationAddLimited = useMemo(
    () => isLimitedIntegrationPlugin(pluginName) && availableOrganizationIntegrations.length > 0,
    [pluginName, availableOrganizationIntegrations],
  );

  const organizationIntegrationCreateButtonTooltip = isOrganizationIntegrationAddLimited
    ? formatMessage(messages.organizationIntegrationAddLimited)
    : undefined;

  const testOrganizationIntegrationConnection = useMemo(
    () =>
      getTestIntegrationConnection({
        pluginName,
        isOrganizational: true,
        context: { organizationId },
      }),
    [pluginName, organizationId],
  );

  // A global integration is tested in this organization, so the server checks the caller's role here.
  const testGlobalIntegrationConnection = testOrganizationIntegrationConnection;

  useEffect(() => {
    if (!integrationId) {
      return;
    }

    const organizationIntegration = availableOrganizationIntegrations.find(
      (value) => value.id === +integrationId,
    );
    const globalIntegration = availableGlobalIntegrations.find(
      (value) => value.id === +integrationId,
    );
    const integration = organizationIntegration ?? globalIntegration;

    if (!integration) {
      return;
    }

    const isGlobal = Boolean(globalIntegration);
    const isOrganizational = Boolean(organizationIntegration);

    setUpdatedParameters({});
    setIntegrationInfo({
      ...integration,
      blocked: isGlobal,
      isGlobal,
      isOrganizational,
    });
  }, [availableGlobalIntegrations, availableOrganizationIntegrations, integrationId]);

  const integrationSettingsExtension = settingsExtensions?.find(
    (ext) => ext.pluginName === pluginName,
  );
  const IntegrationSettingsComponent = (INTEGRATIONS_SETTINGS_COMPONENTS_MAP[
    pluginName as keyof typeof INTEGRATIONS_SETTINGS_COMPONENTS_MAP
  ] ||
    (integrationSettingsExtension && ExtensionLoader)) as
    | ComponentType<IntegrationSettingsViewProps>
    | false;

  const openIntegration = (integration: IntegrationItem) => {
    const { id } = integration;
    dispatch(
      updatePagePropertiesAction({
        id,
      }),
    );
    setIntegrationInfo(integration);
  };

  const addOrganizationIntegration = (
    formData: Record<string, unknown>,
    metaData: Record<string, unknown>,
  ) => {
    const isOrganizational = true;
    const updatedFormData: Record<string, unknown> =
      pluginName === EMAIL ? combineNameAndEmailToFrom(formData) : formData;
    const newData = {
      enabled: true,
      parameters: updatedFormData,
      name: updatedFormData.integrationName || details.name,
      integration_type: details.id,
    };
    trackEvent(ORGANIZATION_SETTINGS_INTEGRATION.clickCreateIntegrationModal(analyticsPluginName));
    dispatch(
      addIntegrationAction(newData, false, pluginName, openIntegration, metaData, isOrganizational),
    );
  };

  const onAddOrganizationIntegration = () => {
    const pluginDetails = { ...details };
    const data = {
      hasWarningMessage: Boolean(
        availableGlobalIntegrations.length && availableOrganizationIntegrations.length === 0,
      ),
      instanceType: pluginName,
      onConfirm: addOrganizationIntegration,
      customProps: {
        pluginDetails,
        modalTitleMessage: formatMessage(messages.noIntegrationsOrganizationButtonAdd),
        globalIntegrationsNoticeBody: formatMessage(messages.organizationIntegrationNoticeBody),
      },
    };
    dispatch(showModalAction({ component: <AddIntegrationModal data={data} /> }));
  };

  const onUpdate = (
    formData: Record<string, unknown>,
    onConfirm: () => void,
    metaData: Record<string, unknown>,
  ) => {
    if (!integrationInfo.id) {
      return;
    }

    const updatedFormData = applyIntegrationFormPrepare(
      pluginName,
      formData,
      // the integration as stored (including parameters saved in this session), as the baseline
      {
        ...integrationInfo.integrationParameters,
        ...updatedParameters.integrationParameters,
      },
    );
    const newData: Record<string, unknown> = {
      enabled: true,
      parameters: updatedFormData,
    };

    if (updatedFormData.integrationName) {
      newData.name = updatedFormData.integrationName;
    }

    dispatch(
      updateIntegrationAction(
        newData,
        false,
        integrationInfo.id,
        pluginName,
        (normalizedData: IntegrationSettingsViewProps['data']) => {
          setUpdatedParameters(normalizedData);
          onConfirm();
          trackEvent(
            ORGANIZATION_SETTINGS_INTEGRATION.clickEditIntegrationModal(analyticsPluginName),
          );
        },
        metaData,
        true,
      ),
    );
  };

  const onRemoveOrganizationIntegration = () => {
    trackEvent(ORGANIZATION_SETTINGS_INTEGRATION.clickDeleteIntegrationModal(analyticsPluginName));
  };

  const updatedData = {
    ...integrationInfo,
    name: updatedParameters.name || integrationInfo.name || '',
    integrationParameters: {
      ...integrationInfo.integrationParameters,
      ...updatedParameters.integrationParameters,
    },
  } as IntegrationSettingsViewProps['data'];

  const allIntegrationListLink = {
    type: ORGANIZATION_SETTINGS_TAB_PAGE,
    payload: { organizationSlug, settingsTab: INTEGRATIONS },
  };
  const pluginIntegrationListLink = {
    ...allIntegrationListLink,
    query: {
      subPage: pluginName,
    },
  };

  const integrationListBreadcrumbs = [
    {
      id: 'integrationList',
      title: formatMessage(messages.integrationList),
      link: allIntegrationListLink,
    },
    {
      id: pluginName,
      title: details.name || pluginName,
    },
  ];
  const integrationBreadcrumbs = [
    {
      id: 'integrationList',
      title: formatMessage(messages.integrationList),
      link: allIntegrationListLink,
    },
    {
      id: pluginName,
      title: details.name || pluginName,
      link: pluginIntegrationListLink,
    },
    {
      id: String(updatedData.id ?? ''),
      title: updatedData.name,
    },
  ];

  const goToPluginIntegrationList = () => {
    dispatch(redirect(pluginIntegrationListLink));
  };

  const resetOrganizationIntegrations = () => {
    trackEvent(
      ORGANIZATION_SETTINGS_INTEGRATION.clickResetToGlobalIntegrationModal(analyticsPluginName),
    );
    dispatch(removeOrganizationIntegrationsByTypeAction(pluginName));
  };

  const onResetOrganizationIntegration = () => {
    trackEvent(
      ORGANIZATION_SETTINGS_INTEGRATION.clickResetToGlobalIntegration(analyticsPluginName),
    );

    const data = {
      onConfirm: resetOrganizationIntegrations,
      modalTitle: formatMessage(messages.resetIntegrations),
      description: formatMessage(messages.organizationIntegrationResetDescription),
      okButtonLabel: formatMessage(COMMON_LOCALE_KEYS.RESET_AND_DELETE),
      isReset: true,
    };
    dispatch(showModalAction({ component: <DeleteIntegrationModal data={data} /> }));
  };

  const getButtons = () =>
    canUpdateOrganizationSettings
      ? [
          {
            name: formatMessage(messages.noIntegrationsOrganizationButtonAdd),
            dataAutomationId: 'addOrganizationIntegrationButton',
            handleButton: onAddOrganizationIntegration,
          },
        ]
      : [];

  const renderIntegrationList = () => (
    <>
      {isAtLeastOneIntegrationAvailable ? (
        <div className={cx('integration-list')}>
          <AvailableIntegrations
            header={formatMessage(messages.organizationIntegrationTitle)}
            text={formatMessage(messages.organizationIntegrationText)}
            integrations={availableOrganizationIntegrations}
            openIntegration={openIntegration}
            testConnection={testOrganizationIntegrationConnection}
            withEmptyState
            hasUpdatePermission={canUpdateOrganizationSettings}
            onCreateClick={onAddOrganizationIntegration}
            onResetClick={onResetOrganizationIntegration}
            createButtonDisabled={isOrganizationIntegrationAddLimited}
            createButtonTooltip={organizationIntegrationCreateButtonTooltip}
          />
          {availableGlobalIntegrations.length > 0 && (
            <AvailableIntegrations
              header={formatMessage(messages.globalIntegrationTitle)}
              text={formatMessage(messages.globalIntegrationText)}
              integrations={availableGlobalIntegrations}
              openIntegration={openIntegration}
              inactive={Boolean(availableOrganizationIntegrations.length)}
              inactiveTooltip={formatMessage(messages.inactiveGlobalIntegrationsOrganization)}
              testConnection={testGlobalIntegrationConnection}
            />
          )}
        </div>
      ) : (
        <EmptyStatePage
          title={formatMessage(messages.noIntegrationsConfiguredYet)}
          description={formatMessage(messages.noIntegrationsConfiguredDescription)}
          buttons={getButtons()}
        />
      )}
    </>
  );

  return (
    <>
      {!integrationId ? (
        <>
          <IntegrationHeader
            data={plugin}
            breadcrumbs={integrationListBreadcrumbs}
            documentationLinkEvent={null}
          />
          {renderIntegrationList()}
        </>
      ) : (
        <>
          <IntegrationHeader
            data={plugin}
            breadcrumbs={integrationBreadcrumbs}
            documentationLinkEvent={null}
          />
          <div className={cx('integration-settings-block')}>
            {IntegrationSettingsComponent ? (
              <IntegrationSettingsComponent
                data={updatedData}
                onUpdate={onUpdate}
                onRemoveConfirm={onRemoveOrganizationIntegration}
                goToPreviousPage={goToPluginIntegrationList}
                extension={integrationSettingsExtension}
                withPreloader
                silentOnError={false}
                isGlobal={integrationInfo.isGlobal}
                isOrganizational={integrationInfo.isOrganizational}
              />
            ) : null}
          </div>
        </>
      )}
    </>
  );
};

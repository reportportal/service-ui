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

import { PLUGIN_TYPE_REMOTE } from 'controllers/plugins/uiExtensions/constants';
import { LDAP, SAML, GITHUB, EMAIL } from 'common/constants/pluginNames';
import { AUTHORIZATION_GROUP_TYPE } from 'common/constants/pluginsGroupTypes';
import { PLUGINS_SUPPORTS_MULTIPLE_INSTANCES, BUILTIN_PLUGINS } from './constants';

export const isIntegrationSupportsMultipleInstances = (instanceType) =>
  PLUGINS_SUPPORTS_MULTIPLE_INSTANCES.indexOf(instanceType) !== -1;

export const isPluginBuiltin = (instanceType) => BUILTIN_PLUGINS.indexOf(instanceType) !== -1;

export const arePluginIntegrationsAllowed = (pluginType, metadata) => {
  if (pluginType === PLUGIN_TYPE_REMOTE) {
    return false;
  }

  return metadata && metadata.isIntegrationsAllowed !== undefined
    ? metadata.isIntegrationsAllowed
    : true;
};

// the plugins whose settings page never runs the connection test (`preventTestConnection`)
const PLUGINS_WITHOUT_CONNECTION_TEST = [LDAP, SAML, GITHUB];

/**
 * Whether a connection test means anything for this plugin. A plugin that does not implement the
 * test would answer every request with an error, and a red badge for that would be a lie — so no
 * badge at all. The list is the settings page's own: the plugins it never tests.
 */
export const isConnectionTestSupported = (instanceType) =>
  !PLUGINS_WITHOUT_CONNECTION_TEST.includes(instanceType);

// service-api saves these types with its own services and does not ask the plugin
const SAVED_WITHOUT_PLUGIN = [EMAIL, 'qa-space'];

/**
 * Whether a switched-off plugin's integrations can still be created and changed. service-api
 * saves Email and QA Space with its own services, and authorization plugins (LDAP, SAML, GitHub)
 * through its auth handler. Every other type asks the loaded plugin for its parameters, and while
 * the plugin is off the server answers 400 ("Plugin for ... isn't installed"). Those stay readable
 * and can be deleted, which does not need the plugin.
 */
export const isEditableWhilePluginOff = (instanceType, groupType) =>
  groupType === AUTHORIZATION_GROUP_TYPE || SAVED_WITHOUT_PLUGIN.includes(instanceType);

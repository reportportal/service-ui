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
import Parser from 'html-react-parser';
import classNames from 'classnames/bind';
import { defineMessages, useIntl } from 'react-intl';
import { ConfigurationIcon, ExternalLinkIcon } from '@reportportal/ui-kit';
import InstructionIcon from 'common/img/newIcons/instruction-inline.svg';
import { pluginDocsLinks } from './docsLinks';
import styles from './pluginDocsFooter.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  managingPlugins: {
    id: 'PluginDocsFooter.managingPlugins',
    defaultMessage: 'Managing Plugins',
  },
  managingPluginsDescription: {
    id: 'PluginDocsFooter.managingPluginsDescription',
    defaultMessage: 'How to install, upgrade and downgrade plugins from the marketplace.',
  },
  pluginDocs: {
    id: 'PluginDocsFooter.pluginDocs',
    defaultMessage: 'Plugin Documentation',
  },
  pluginDocsDescription: {
    id: 'PluginDocsFooter.pluginDocsDescription',
    defaultMessage: 'How to set up and configure this plugin.',
  },
  globalIntegrations: {
    id: 'PluginDocsFooter.globalIntegrations',
    defaultMessage: 'Global Integrations',
  },
  globalIntegrationsDescription: {
    id: 'PluginDocsFooter.globalIntegrationsDescription',
    defaultMessage: 'How instance-level integrations apply to organizations and projects.',
  },
});

const LINKS = [
  {
    key: 'managingPlugins',
    icon: Parser(InstructionIcon),
    label: messages.managingPlugins,
    description: messages.managingPluginsDescription,
  },
  {
    key: 'pluginDocs',
    icon: Parser(InstructionIcon),
    label: messages.pluginDocs,
    description: messages.pluginDocsDescription,
  },
  {
    key: 'globalIntegrations',
    icon: <ConfigurationIcon />,
    label: messages.globalIntegrations,
    description: messages.globalIntegrationsDescription,
  },
];

/**
 * The documentation links at the foot of a plugin's page: how plugins are managed, this plugin's
 * own page, and its Global integration section. A link with nowhere to go is left out rather than
 * pointed somewhere generic.
 */
export const PluginDocsFooter = ({ name = null, registryId = null, homepage = null }) => {
  const { formatMessage } = useIntl();
  const hrefs = pluginDocsLinks({ names: [registryId, name], homepage });
  const links = LINKS.filter(({ key }) => hrefs[key]);

  return (
    <footer className={cx('plugin-docs-footer')} data-automation-id="pluginDocsFooter">
      {links.map(({ key, icon, label, description }) => (
        <div key={key} className={cx('item')}>
          <span className={cx('icon')}>{icon}</span>
          <div className={cx('text')}>
            <a
              className={cx('link')}
              href={hrefs[key]}
              target="_blank"
              rel="noopener noreferrer"
              data-automation-id={`${key}DocsLink`}
            >
              {formatMessage(label)}
              <span className={cx('external')}>
                <ExternalLinkIcon />
              </span>
            </a>
            <p className={cx('description')}>{formatMessage(description)}</p>
          </div>
        </div>
      ))}
    </footer>
  );
};

PluginDocsFooter.propTypes = {
  /** The installed plugin's name — its Plugin-Id on RP6 — read when there is no registry id. */
  name: PropTypes.string,
  /** The registry id (Plugin-Id), the key the documentation map is read by first. */
  registryId: PropTypes.string,
  /** The registry's `homepage`, preferred for the plugin's own page unless it is a GitHub repo. */
  homepage: PropTypes.string,
};

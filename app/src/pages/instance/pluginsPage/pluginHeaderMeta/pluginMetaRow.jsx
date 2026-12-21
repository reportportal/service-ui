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
import classNames from 'classnames/bind';
import { defineMessages, useIntl } from 'react-intl';
import { PLUGINS_FILTER_MESSAGES } from 'common/constants/pluginsFilter';
import { ALL_GROUP_TYPE } from 'common/constants/pluginsGroupTypes';
import styles from './pluginMetaRow.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  category: {
    id: 'PluginMetaRow.category',
    defaultMessage: 'Category:',
  },
  latestVersion: {
    id: 'PluginMetaRow.latestVersion',
    defaultMessage: 'Latest version:',
  },
  currentVersion: {
    id: 'PluginMetaRow.currentVersion',
    defaultMessage: 'Current version:',
  },
});

/**
 * The line under a plugin's name on both plugin pages: "Category: {group} │ Latest version: X" on
 * a plugin offered for install, "Current version: X" on one that is installed (02 · Plugin Detail,
 * every frame). The category is the chip's own label, so the page and the filter name a group the
 * same way; a group with no chip of its own is left out rather than printed as a raw id.
 *
 * <p>Anything after the version is the caller's, as one more segment.
 */
export const PluginMetaRow = ({
  groupType = null,
  version = null,
  installed = false,
  children,
}) => {
  const { formatMessage } = useIntl();
  const category =
    groupType && groupType !== ALL_GROUP_TYPE ? PLUGINS_FILTER_MESSAGES[groupType] : null;

  if (!category && !version && !children) {
    return null;
  }

  return (
    // The separator is each segment's left edge, and the inner row is pulled left by exactly that
    // much under a clipping box: a segment that wraps to start a line takes its separator into the
    // clipped strip, so no line opens with one.
    <div className={cx('meta-row')} data-automation-id="pluginMetaRow">
      <div className={cx('segments')}>
        {category && (
          <span className={cx('segment')} data-automation-id="pluginMetaCategory">
            <span className={cx('label')}>{formatMessage(messages.category)}</span>{' '}
            <span className={cx('value')}>{formatMessage(category)}</span>
          </span>
        )}
        {version && (
          <span className={cx('segment')} data-automation-id="pluginMetaVersion">
            <span className={cx('label')}>
              {formatMessage(installed ? messages.currentVersion : messages.latestVersion)}
            </span>{' '}
            <span className={cx('value')}>{version}</span>
          </span>
        )}
        {children && <span className={cx('segment')}>{children}</span>}
      </div>
    </div>
  );
};

PluginMetaRow.propTypes = {
  /** The plugin's group, as the catalogue and the local plugin both carry it. */
  groupType: PropTypes.string,
  version: PropTypes.string,
  /** Installed: the version is the one running here, not the newest published. */
  installed: PropTypes.bool,
  children: PropTypes.node,
};

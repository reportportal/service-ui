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
import { SearchField } from 'components/fields/searchField';
import styles from './pluginsPageHeader.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  title: {
    id: 'PluginsPage.marketplaceTitle',
    defaultMessage: 'Plugins',
  },
  searchPlaceholder: {
    id: 'PluginsCatalog.searchPlaceholder',
    defaultMessage: 'Search plugins by name',
  },
});

/**
 * The marketplace page's own header (Figma "Header. TCL", 27047:38212): the page name on the left,
 * search and Upload Plugin on the right.
 *
 * <p>Search is the collapsing kind the design draws — an icon that opens into a field — and it is
 * offered only where there is a list to search; a plugin's own page keeps the title alone. The
 * upload control arrives ready-made, absent when the instance switches uploads off.
 */
export const PluginsPageHeader = ({
  query = '',
  onQueryChange = () => {},
  showSearch = true,
  actions = null,
}) => {
  const { formatMessage } = useIntl();

  return (
    <div className={cx('plugins-page-header')} data-automation-id="pluginsPageHeader">
      <h1 className={cx('title')}>{formatMessage(messages.title)}</h1>
      <div className={cx('controls')}>
        {showSearch && (
          <div className={cx('search')} data-automation-id="pluginsSearch">
            <SearchField
              searchValue={query}
              setSearchValue={onQueryChange}
              onFilterChange={() => {}}
              placeholder={formatMessage(messages.searchPlaceholder)}
            />
          </div>
        )}
        {actions}
      </div>
    </div>
  );
};

PluginsPageHeader.propTypes = {
  query: PropTypes.string,
  onQueryChange: PropTypes.func,
  /** Whether there is a list on the page to search. */
  showSearch: PropTypes.bool,
  /** The header's right-hand actions, e.g. Upload Plugin. */
  actions: PropTypes.node,
};

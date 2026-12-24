/*!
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

import classNames from 'classnames/bind';
import PropTypes from 'prop-types';
import { useIntl } from 'react-intl';
import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AbsRelTime } from 'components/main/absRelTime';
import { userInfoSelector } from 'controllers/user';
import { activeOrganizationSelector } from 'controllers/organization';
import { getRoleBadgesData } from 'common/utils/permissions/getRoleTitle';
import { DEFAULT_PAGE_SIZE, DEFAULT_PAGINATION, PAGE_KEY } from 'controllers/pagination';
import { prepareActiveOrganizationUsersAction } from 'controllers/organization/users';
import { UserNameCell } from 'pages/common/membersPage/userNameCell/userNameCell';
import { MembersListTable } from '../../../common/users/membersListTable';
import { messages } from '../../../common/users/membersListTable/messages';
import { OrganizationUsersActionMenu } from './organizationUsersActionMenu';
import { ORGANIZATION_PAGE_EVENTS } from 'components/main/analytics/events/ga4Events/organizationsPageEvents';
import styles from './organizationUsersListTable.scss';

const cx = classNames.bind(styles);

export const OrganizationTeamListTable = ({
  users,
  onChangeSorting,
  sortingDirection,
  pageSize,
  activePage,
  itemCount,
  pageCount,
  onChangePage,
  onChangePageSize,
}) => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const currentUser = useSelector(userInfoSelector);
  const organizationSlug = useSelector(activeOrganizationSelector)?.slug;

  const data = useMemo(
    () =>
      users.map(
        ({
          id,
          email,
          full_name: fullName,
          stats,
          instance_role: instanceRole,
          last_login_at: lastLogin,
          org_role: orgRole,
          account_type: accountType,
        }) => {
          const projectsCount = stats.project_stats.total_count;
          const isCurrentUser = id === currentUser.id;
          const memberBadges = getRoleBadgesData(instanceRole, null, isCurrentUser);

          return {
            id,
            fullName: {
              content: fullName,
              component: (
                <UserNameCell
                  userId={id}
                  fullName={fullName}
                  fallbackName={email}
                  badges={memberBadges}
                />
              ),
            },
            email,
            lastLogin: {
              content: lastLogin,
              component: lastLogin ? (
                <AbsRelTime startTime={lastLogin} customClass={cx('date')} />
              ) : (
                <span>n/a</span>
              ),
            },
            permissions: orgRole,
            projects: projectsCount,
            metaData: {
              id,
              fullName,
              accountType,
              orgRole,
            },
          };
        },
      ),
    [users, currentUser.id],
  );

  const primaryColumn = {
    key: 'fullName',
    header: formatMessage(messages.name),
  };

  const fixedColumns = [
    {
      key: 'email',
      header: formatMessage(messages.email),
      width: 208,
      align: 'left',
    },
    {
      key: 'lastLogin',
      header: formatMessage(messages.lastLogin),
      width: 156,
      align: 'left',
    },
    {
      key: 'permissions',
      header: formatMessage(messages.role),
      width: 114,
      align: 'left',
    },
    {
      key: 'projects',
      header: formatMessage(messages.projects),
      width: 104,
      align: 'right',
    },
  ];

  const onTableSorting = ({ key }) => {
    onChangeSorting(key);
    dispatch(prepareActiveOrganizationUsersAction({ organizationSlug }));
  };

  return (
    <MembersListTable
      data={data}
      primaryColumn={primaryColumn}
      fixedColumns={fixedColumns}
      onTableSorting={onTableSorting}
      showPagination={itemCount > 0}
      renderRowActions={(metaData) => <OrganizationUsersActionMenu user={metaData} />}
      sortingDirection={sortingDirection}
      pageSize={pageSize}
      activePage={activePage}
      itemCount={itemCount}
      pageCount={pageCount}
      onChangePage={onChangePage}
      onChangePageSize={onChangePageSize}
      changePageSizeEvent={ORGANIZATION_PAGE_EVENTS.getChangePageSizeEvent('organization_users')}
    />
  );
};

OrganizationTeamListTable.propTypes = {
  users: PropTypes.array,
  sortingDirection: PropTypes.string,
  onChangeSorting: PropTypes.func,
  pageSize: PropTypes.number,
  activePage: PropTypes.number,
  itemCount: PropTypes.number.isRequired,
  pageCount: PropTypes.number.isRequired,
  onChangePage: PropTypes.func.isRequired,
  onChangePageSize: PropTypes.func.isRequired,
};

OrganizationTeamListTable.defaultProps = {
  users: [],
  pageSize: DEFAULT_PAGE_SIZE,
  activePage: DEFAULT_PAGINATION[PAGE_KEY],
};

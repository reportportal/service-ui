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

import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import React, { Component, Fragment } from 'react';
import { connect } from 'react-redux';
import { defineMessages, injectIntl } from 'react-intl';
import Parser from 'html-react-parser';
import { showNotification, NOTIFICATION_TYPES } from 'controllers/notification';
import { showModalAction } from 'controllers/modal';
import { userInfoSelector, fetchUserAction, isAdminSelector } from 'controllers/user';
import { logoutAction } from 'controllers/auth';
import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { INTERNAL } from 'common/constants/accountType';
import styles from './userInfo.scss';
import PencilIcon from './img/pencil-icon-inline.svg';

const cx = classNames.bind(styles);

const messages = defineMessages({
  submitSuccess: {
    id: 'UserInfo.submitSuccess',
    defaultMessage: 'Changes have been saved successfully',
  },
  emailChanged: {
    id: 'UserInfo.emailChanged',
    defaultMessage: 'Your email has been changed. Please sign in again with the new email',
  },
  submitError: {
    id: 'UserInfo.submitError',
    defaultMessage: "Error! Can't save changes",
  },
});

@connect(
  (state) => ({
    name: userInfoSelector(state).fullName,
    email: userInfoSelector(state).email,
    isAdmin: isAdminSelector(state),
  }),
  { showNotification, showModalAction, fetchUserAction, logoutAction },
)
@injectIntl
export class UserInfo extends Component {
  static propTypes = {
    userId: PropTypes.string,
    name: PropTypes.string,
    email: PropTypes.string,
    accountType: PropTypes.string,
    intl: PropTypes.object.isRequired,
    showModalAction: PropTypes.func.isRequired,
    showNotification: PropTypes.func.isRequired,
    fetchUserAction: PropTypes.func,
    logoutAction: PropTypes.func,
    isAdmin: PropTypes.bool,
  };
  static defaultProps = {
    userId: '',
    name: '',
    email: '',
    accountType: '',
    fetchUserAction: () => {},
    logoutAction: () => {},
    isAdmin: false,
  };

  onEdit = () => {
    this.props.showModalAction({
      id: 'editPersonalInformationModal',
      data: {
        onEdit: this.editInfoHandler,
        info: {
          name: this.props.name,
          email: this.props.email,
        },
        // only an administrator may change an email, their own included (the server refuses it otherwise)
        canEditEmail: this.props.isAdmin,
      },
    });
  };
  editInfoHandler = (data) =>
    fetch(URLS.userInfo(this.props.userId), {
      method: 'put',
      data: this.props.isAdmin
        ? { fullName: data.name, email: data.email }
        : { fullName: data.name },
    })
      .then(() => {
        // The email is the login: the server revokes the user's tokens when it changes,
        // so the current session cannot be continued.
        const isEmailChanged =
          this.props.isAdmin &&
          (data.email || '').trim().toLowerCase() !== (this.props.email || '').trim().toLowerCase();
        if (isEmailChanged) {
          this.props.showNotification({
            message: this.props.intl.formatMessage(messages.emailChanged),
            type: NOTIFICATION_TYPES.SUCCESS,
          });
          this.props.logoutAction();
          return;
        }
        this.props.fetchUserAction();
        this.props.showNotification({
          message: this.props.intl.formatMessage(messages.submitSuccess),
          type: NOTIFICATION_TYPES.SUCCESS,
        });
      })
      .catch((error) => {
        // The server explains a refused change (e.g. the email is taken or not allowed);
        // show that instead of a generic failure.
        this.props.showNotification({
          message: error?.message || this.props.intl.formatMessage(messages.submitError),
          type: NOTIFICATION_TYPES.ERROR,
        });
      });

  render() {
    const { accountType, name, email, isAdmin } = this.props;
    return (
      <Fragment>
        <div className={cx('name-line')}>
          <span className={cx('name')}>{name}</span>
          {accountType === INTERNAL && (
            <span
              className={cx('pencil-icon')}
              onClick={() => {
                this.onEdit();
              }}
            >
              {Parser(PencilIcon)}
            </span>
          )}
        </div>
        <div className={cx('email-line')}>
          <span className={cx('email')}>{email}</span>
          {accountType === INTERNAL && isAdmin && (
            <div
              className={cx('pencil-icon')}
              onClick={() => {
                this.onEdit();
              }}
            >
              {Parser(PencilIcon)}
            </div>
          )}
        </div>
      </Fragment>
    );
  }
}

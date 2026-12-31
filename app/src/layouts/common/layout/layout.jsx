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
import { ScrollWrapper } from 'components/main/scrollWrapper';
import { getStorageItem, setStorageItem } from 'common/utils';
import { ACTIVITY_TIMESTAMP } from 'controllers/user/constants';
import { sessionExpirationTimeSelector } from 'controllers/appInfo';
import { logoutAction } from 'controllers/auth';
import styles from './layout.scss';

const cx = classNames.bind(styles);

// The activity events come many times a second, localStorage is read and written synchronously and
// each write is an event in the other tabs
const ACTIVITY_UPDATE_INTERVAL = 5000;

@connect(
  (state) => ({
    sessionExpirationConfig: sessionExpirationTimeSelector(state),
  }),
  {
    logout: logoutAction,
  },
)
export class Layout extends Component {
  static propTypes = {
    children: PropTypes.node,
    Banner: PropTypes.elementType,
    Header: PropTypes.elementType,
    Sidebar: PropTypes.elementType,
    fullWidthContainer: PropTypes.bool,
    hideBanner: PropTypes.bool,
    hideHeader: PropTypes.bool,
    hideSidebar: PropTypes.bool,
    rawContent: PropTypes.bool,
    sessionExpirationConfig: PropTypes.number.isRequired,
    logout: PropTypes.func.isRequired,
  };
  static defaultProps = {
    children: null,
    Banner: null,
    Header: null,
    Sidebar: null,
    fullWidthContainer: false,
    hideBanner: false,
    hideHeader: false,
    hideSidebar: false,
    rawContent: false,
  };

  state = {
    sideMenuOpened: false,
    resetScroll: false,
  };

  componentDidMount() {
    window.addEventListener('resize', this.windowResizeHandler, false);
    if (this.props.sessionExpirationConfig !== Infinity) this.addActivityListener();
  }

  componentDidUpdate(prevProps) {
    // reset the scroll state in case of new page content
    if (prevProps.children !== this.props.children) {
      this.markScrollToReset();
    }
  }

  markScrollToReset = () => {
    this.setState({
      resetScroll: true,
    });
  };

  unmarkScrollToReset = () => {
    this.setState({
      resetScroll: false,
    });
  };

  componentWillUnmount() {
    window.removeEventListener('resize', this.windowResizeHandler, false);
    this.removeActivityListener();
  }

  windowResizeHandler = () => {
    if (this.state.sideMenuOpened && window.innerWidth > 767) {
      this.setState({ sideMenuOpened: false });
    }
  };

  toggleSideMenu = () => {
    this.setState({ sideMenuOpened: !this.state.sideMenuOpened });
  };

  addActivityListener() {
    const events = ['mousemove', 'keydown', 'scroll', 'click', 'resize'];
    events.forEach((event) => window.addEventListener(event, this.onActivityChange));
  }
  removeActivityListener() {
    const events = ['mousemove', 'keydown', 'scroll', 'click', 'resize'];
    events.forEach((event) => window.removeEventListener(event, this.onActivityChange));
  }

  activityUpdateTime = 0;

  onActivityChange = () => {
    const { sessionExpirationConfig, logout } = this.props;
    const currentTime = Date.now();
    if (currentTime - this.activityUpdateTime < ACTIVITY_UPDATE_INTERVAL) {
      return;
    }
    this.activityUpdateTime = currentTime;

    // a missing timestamp (e.g. removed by another tab) means "active now", not "expired"
    const storedTimestamp = getStorageItem(ACTIVITY_TIMESTAMP);
    const lastActivityTimestamp = storedTimestamp === null ? currentTime : Number(storedTimestamp);
    if (currentTime - lastActivityTimestamp >= sessionExpirationConfig) {
      logout();
    } else {
      setStorageItem(ACTIVITY_TIMESTAMP, currentTime);
    }
  };

  render() {
    const {
      Header,
      Sidebar,
      Banner,
      rawContent,
      fullWidthContainer,
      hideBanner,
      hideHeader,
      hideSidebar,
      children,
    } = this.props;
    const header = (
      <div className={cx('header-container')}>
        {Header && (
          <Header
            isSideMenuOpened={this.state.sideMenuOpened}
            toggleSideMenu={this.toggleSideMenu}
          />
        )}
      </div>
    );

    return (
      <div className={cx('layout')}>
        <div
          className={cx('slide-container', {
            'side-menu-opened': !hideSidebar && this.state.sideMenuOpened,
          })}
        >
          {!hideSidebar && (
            <div className={cx('sidebar-container')}>
              {Sidebar && (
                <Sidebar
                  onClickNavBtn={() => {
                    this.state.sideMenuOpened && this.setState({ sideMenuOpened: false });
                  }}
                />
              )}
            </div>
          )}
          <div className={cx('content', { 'content-without-sidebar': hideSidebar })}>
            {!hideBanner && Banner && (
              <div className={cx('banner-container')}>
                <Banner />
              </div>
            )}
            {rawContent ? (
              <>
                {!hideHeader && header}
                {children}
              </>
            ) : (
              <ScrollWrapper
                withBackToTop
                resetRequired={this.state.resetScroll}
                onReset={this.unmarkScrollToReset}
              >
                <div className={cx('scrolling-content')}>
                  {!hideHeader && header}
                  <div
                    className={cx('page-container', {
                      'full-width-page-container': fullWidthContainer,
                    })}
                  >
                    {children}
                  </div>
                </div>
              </ScrollWrapper>
            )}
            {!hideSidebar && (
              <div
                className={cx('sidebar-close-area', { visible: this.state.sideMenuOpened })}
                onClick={this.toggleSideMenu}
              />
            )}
          </div>
        </div>
      </div>
    );
  }
}

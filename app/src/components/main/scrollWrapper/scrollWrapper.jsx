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
import classNames from 'classnames/bind';
import PropTypes from 'prop-types';
import Parser from 'html-react-parser';
import { SpringSystem } from 'rebound';
import { Scrollbars } from 'react-custom-scrollbars-2';
import { forceCheck } from 'react-lazyload';
import { scrollEventObserver, BACK_TO_TOP_EVENT } from 'common/observers/scrollObserver';
import BackToTopIcon from './img/back-to-top-inline.svg';
import styles from './scrollWrapper.scss';

const cx = classNames.bind(styles);
const SCROLL_HEIGHT = 800;

export class ScrollWrapper extends Component {
  static propTypes = {
    initialScrollRight: PropTypes.bool,
    children: PropTypes.node,
    autoHide: PropTypes.bool,
    autoHeight: PropTypes.bool,
    autoHeightMin: PropTypes.number,
    autoHideTimeout: PropTypes.number,
    autoHeightMax: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    renderTrackHorizontal: PropTypes.func,
    renderTrackVertical: PropTypes.func,
    renderThumbHorizontal: PropTypes.func,
    renderThumbVertical: PropTypes.func,
    renderView: PropTypes.func,
    onLazyLoad: PropTypes.oneOfType([PropTypes.func, PropTypes.bool]),
    hideTracksWhenNotNeeded: PropTypes.bool,
    thumbMinSize: PropTypes.number,
    withBackToTop: PropTypes.bool,
    withFooter: PropTypes.bool,
    resetRequired: PropTypes.bool,
    thinScrollbars: PropTypes.bool,
    onReset: PropTypes.func,
    className: PropTypes.string,
    classNameBackToTop: PropTypes.string,
    backToTopEventEnabled: PropTypes.bool,
    scrollContainerRef: PropTypes.oneOfType([
      PropTypes.func,
      PropTypes.shape({ current: PropTypes.any }),
    ]),
    updateOnResize: PropTypes.bool,
  };
  static defaultProps = {
    initialScrollRight: false,
    className: '',
    classNameBackToTop: '',
    children: null,
    autoHide: false,
    autoHeight: false,
    autoHeightMin: 0,
    autoHeightMax: '100%',
    autoHideTimeout: 500,
    renderTrackHorizontal: (props) => (
      <div {...props} style={{ ...props.style, height: 8 }} className={cx('track-horizontal')} />
    ),
    renderTrackVertical: (props) => (
      <div {...props} style={{ ...props.style, width: 8 }} className={cx('track-vertical')} />
    ),
    renderThumbHorizontal: (props) => <div {...props} className={cx('thumb-horizontal')} />,
    renderThumbVertical: (props) => <div {...props} className={cx('thumb-vertical')} />,
    renderView: ({ withFooter, ...props }) => (
      <div {...props} className={cx('scrolling-content', { 'with-footer': withFooter })} />
    ),
    onLazyLoad: false,
    hideTracksWhenNotNeeded: false,
    thumbMinSize: 30,
    withBackToTop: false,
    withFooter: false,
    resetRequired: false,
    thinScrollbars: false,
    onReset: () => {},
    backToTopEventEnabled: false,
    scrollContainerRef: null,
    updateOnResize: false,
  };
  state = {
    showButton: false,
  };

  renderThinTrackHorizontal = (props) => (
    <div {...props} style={{ ...props.style, height: 5 }} className={cx('track-horizontal')} />
  );

  renderThinTrackVertical = (props) => (
    <div {...props} style={{ ...props.style, width: 5 }} className={cx('track-vertical')} />
  );

  componentDidMount() {
    this.props.initialScrollRight && this.scrollbars.scrollToRight();
    if (this.props.withBackToTop) {
      this.springSystem = new SpringSystem();
      this.spring = this.springSystem.createSpring();
      this.spring.addListener({ onSpringUpdate: this.handleSpringUpdate });
      this.stopScroll = false;
    }
    this.applyScrollReset();
    this.updateScrollContainerRef();
    this.observeResize();
  }

  componentDidUpdate() {
    this.applyScrollReset();
    this.updateScrollContainerRef();
  }

  applyScrollReset = () => {
    if (this.props.resetRequired) {
      this.scrollbars.scrollTop(0);
      this.props.onReset();
    }
  };

  // the custom scrollbar re-measures only on window resize / own update, not on container or content resize
  observeResize = () => {
    if (!this.props.updateOnResize || typeof ResizeObserver === 'undefined') {
      return;
    }

    const { container, view } = this.scrollbars;
    this.resizeObserver = new ResizeObserver(() => this.scrollbars?.update());
    this.resizeObserver.observe(container);
    if (view.firstElementChild) {
      this.resizeObserver.observe(view.firstElementChild);
    }
  };

  componentWillUnmount() {
    this.resizeObserver?.disconnect();
    if (this.props.withBackToTop) {
      this.springSystem.deregisterSpring(this.spring);
      this.springSystem.removeAllListeners();
      this.springSystem = undefined;
      this.spring.destroy();
      this.spring = undefined;
    }
  }

  getScrollTop = () => this.scrollbars.getScrollTop();

  setupRef = (scrollbars) => {
    this.scrollbars = scrollbars;
  };

  updateScrollContainerRef = () => {
    if (this.props.scrollContainerRef && this.scrollbars) {
      const viewElement = this.scrollbars.view;

      if (viewElement) {
        if (typeof this.props.scrollContainerRef === 'function') {
          this.props.scrollContainerRef(viewElement);
        } else if (this.props.scrollContainerRef.current !== undefined) {
          this.props.scrollContainerRef.current = viewElement;
        }
      }
    }
  };

  handleSpringUpdate = (spring) => {
    const val = spring.getCurrentValue();
    if (this.stopScroll) {
      return;
    } else if (val < 1) {
      this.scrollbars.scrollTop(0);
      this.stopScroll = true;
      return;
    }
    this.scrollbars.scrollTop(val);
  };

  scrollTop = () => {
    this.stopScroll = false;
    const scrollTop = this.scrollbars.getScrollTop();
    this.spring.setCurrentValue(scrollTop).setAtRest();
    this.spring.setEndValue(0);

    if (this.props.backToTopEventEnabled) {
      scrollEventObserver.publish(BACK_TO_TOP_EVENT);
    }
  };

  handleScrollFrame = ({ scrollTop, scrollLeft, top }) => {
    const { lastViewScrollTop, lastViewScrollLeft } = this.scrollbars;
    const { withBackToTop, onLazyLoad } = this.props;

    const isBackToTopVisible = withBackToTop && scrollTop >= SCROLL_HEIGHT;
    if (isBackToTopVisible !== this.state.showButton) {
      this.setState({ showButton: isBackToTopVisible });
    }

    if (onLazyLoad !== false && top > 0.9) {
      onLazyLoad();
    }
    if (scrollTop !== lastViewScrollTop) {
      this.scrollbars.thumbVertical.style.opacity = 1;
    }
    if (scrollLeft !== lastViewScrollLeft) {
      this.scrollbars.thumbHorizontal.style.opacity = 1;
    }
    forceCheck();
  };

  handleScrollStop = () => {
    this.scrollbars.thumbVertical.style.opacity = '';
    this.scrollbars.thumbHorizontal.style.opacity = '';
  };

  renderView = (props) => this.props.renderView({ withFooter: this.props.withFooter, ...props });

  render() {
    return (
      // base props are defined. For more info see https://github.com/malte-wessel/react-custom-scrollbars/blob/master/docs/API.md
      <Scrollbars
        ref={this.setupRef}
        className={cx(
          'scroll-component',
          { 'scroll-component--thin': this.props.thinScrollbars },
          this.props.className,
        )}
        autoHide={this.props.autoHide}
        autoHeight={this.props.autoHeight}
        autoHeightMin={this.props.autoHeightMin}
        autoHeightMax={this.props.autoHeightMax}
        autoHideTimeout={this.props.autoHideTimeout}
        renderTrackHorizontal={
          this.props.thinScrollbars
            ? this.renderThinTrackHorizontal
            : this.props.renderTrackHorizontal
        }
        renderTrackVertical={
          this.props.thinScrollbars ? this.renderThinTrackVertical : this.props.renderTrackVertical
        }
        renderThumbHorizontal={this.props.renderThumbHorizontal}
        renderThumbVertical={this.props.renderThumbVertical}
        renderView={this.renderView}
        hideTracksWhenNotNeeded={this.props.hideTracksWhenNotNeeded}
        thumbMinSize={this.props.thumbMinSize}
        onScrollFrame={this.handleScrollFrame}
        onScrollStop={this.handleScrollStop}
      >
        {this.props.children}
        {this.state.showButton && (
          <div className={cx('back-to-top', this.props.classNameBackToTop)}>
            <button className={cx('back-to-top-button')} onClick={this.scrollTop} tabIndex={0}>
              <i className={cx('top-icon')}>{Parser(BackToTopIcon)}</i>
            </button>
          </div>
        )}
      </Scrollbars>
    );
  }
}

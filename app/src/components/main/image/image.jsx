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

import React, { Component, createRef, isValidElement } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { fetch, ERROR_CANCELED } from 'common/utils/fetch';
import { DottedPreloader } from 'components/preloaders/dottedPreloader';
import { registerImageRequest } from './imageRequestGroups';
import { enqueueImageRequest, runImageRequestImmediately } from './imageRequestQueue';
import { cacheImage, getCachedImage } from './imageBlobCache';
import styles from './image.scss';

const cx = classNames.bind(styles);

const LAZY_ROOT_MARGIN = '200px';

export class Image extends Component {
  static propTypes = {
    src: PropTypes.string.isRequired,
    alt: PropTypes.string,
    isStatic: PropTypes.bool,
    // an image URL, or an element to render instead of the image
    fallback: PropTypes.oneOfType([PropTypes.string, PropTypes.element]),
    preloaderColor: PropTypes.string,
    requestParams: PropTypes.object,
    requestGroup: PropTypes.string,
    lazy: PropTypes.bool,
    // keep the loaded image to show it without a request when it is mounted again
    cached: PropTypes.bool,
  };

  static defaultProps = {
    alt: '',
    isStatic: false,
    fallback: null,
    preloaderColor: '',
    requestParams: {},
    requestGroup: '',
    lazy: false,
    cached: false,
  };

  constructor(props) {
    super(props);

    this.state = {
      fileURL: null,
      loading: !props.isStatic,
      error: false,
    };
    this.loaderRef = createRef();
    this.observer = null;
    this.isVisible = false;
    this.isRequested = false;
    this.isObservationPending = false;
  }

  componentDidMount() {
    if (this.loadFromCache()) {
      return;
    }
    if (this.shouldLoadLazily()) {
      this.observeVisibility();
    } else {
      this.fetchImage();
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.src !== this.props.src) {
      this.cancelPendingRequest();
      this.isRequested = false;
      if (this.loadFromCache()) {
        return;
      }
      if (this.shouldLoadLazily()) {
        this.restartLazyObservation();
        return;
      }
    }
    if (this.shouldFetch()) {
      this.fetchImage();
    }
  }

  shouldFetch = () =>
    !this.props.isStatic &&
    !this.isRequested &&
    !this.isObservationPending &&
    (!this.observer || this.isVisible);

  restartLazyObservation = () => {
    this.disconnectObserver();
    this.isVisible = false;
    this.isObservationPending = true;
    this.setState({ loading: true }, () => {
      this.isObservationPending = false;
      this.observeVisibility();
    });
  };

  componentWillUnmount() {
    this.disconnectObserver();
    this.cancelPendingRequest();
    this.revokeURL();
  }

  loadFromCache = () => {
    const file = this.props.cached && !this.props.isStatic && getCachedImage(this.props.src);
    if (!file) {
      return false;
    }
    this.disconnectObserver();
    this.isRequested = true;
    this.createURL(file);
    return true;
  };

  shouldLoadLazily = () =>
    this.props.lazy && !this.props.isStatic && typeof IntersectionObserver !== 'undefined';

  observeVisibility = () => {
    const node = this.loaderRef.current;

    if (!node) {
      this.fetchImage();
      return;
    }

    this.observer = new IntersectionObserver(this.handleIntersection, {
      rootMargin: LAZY_ROOT_MARGIN,
    });
    this.observer.observe(node);
  };

  disconnectObserver = () => {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  };

  handleIntersection = (entries) => {
    this.isVisible = entries[entries.length - 1].isIntersecting;

    if (this.isVisible) {
      if (!this.isRequested) {
        this.fetchImage();
      }
    } else if (this.isRequested) {
      this.cancelPendingRequest();
      this.isRequested = false;
    }
  };

  cancelPendingRequest = () => {
    if (this.unregisterRequest) {
      this.unregisterRequest();
      this.unregisterRequest = null;
    }
    if (this.cancelRequest) {
      this.cancelRequest();
      this.cancelRequest = null;
    }
  };

  getURL = () => {
    const { src, fallback, isStatic } = this.props;
    const { error, loading, fileURL } = this.state;
    if (isStatic) {
      return src;
    }
    if (loading) {
      return null;
    }
    let url;
    if (error) {
      url = fallback;
    } else {
      url = fileURL;
    }
    return url;
  };

  fetchImage = () => {
    if (!this.props.isStatic) {
      this.cancelPendingRequest();
      this.isRequested = true;

      this.setState({
        loading: true,
      });

      const requestFile = (registerCancel) =>
        fetch(this.props.src, {
          responseType: 'blob',
          ...this.props.requestParams,
          abort: (cancel) => {
            registerCancel(cancel);
          },
        });

      const task = this.props.requestGroup
        ? enqueueImageRequest(requestFile)
        : runImageRequestImmediately(requestFile);

      this.cancelRequest = task.cancel;
      if (this.props.requestGroup) {
        this.unregisterRequest = registerImageRequest(this.props.requestGroup, task.cancel);
      }

      task.promise
        .then((file) => {
          this.releaseRequest(task.cancel);
          this.props.cached && cacheImage(this.props.src, file);
          this.createURL(file);
        })
        .catch((error) => {
          if (error?.message === ERROR_CANCELED) {
            if (this.cancelRequest === task.cancel) {
              this.releaseRequest(task.cancel);
              this.isRequested = false;
            }
            return;
          }
          this.releaseRequest(task.cancel);
          this.disconnectObserver();
          this.setState({ error: true, loading: false });
        });
    }
  };

  releaseRequest = (cancel) => {
    if (this.cancelRequest !== cancel) {
      return;
    }
    if (this.unregisterRequest) {
      this.unregisterRequest();
      this.unregisterRequest = null;
    }
    this.cancelRequest = null;
  };

  normalizeFileTypeForSvg = (file) => {
    if (file.type.includes('text/xml')) {
      return new Blob([file], { type: 'image/svg+xml' });
    }

    return file;
  };

  createURL = (file) => {
    this.disconnectObserver();
    const normalizedFile = this.normalizeFileTypeForSvg(file);
    this.setState({ loading: false, fileURL: URL.createObjectURL(normalizedFile), error: false });
  };

  revokeURL = () => {
    if (!this.state.fileURL) {
      return;
    }
    URL.revokeObjectURL(this.state.fileURL);
  };

  render() {
    const {
      src,
      alt,
      fallback,
      isStatic,
      preloaderColor,
      requestParams,
      requestGroup,
      lazy,
      cached,
      ...rest
    } = this.props;
    const { loading, error } = this.state;

    if (error && !loading && !isStatic && isValidElement(fallback)) {
      return fallback;
    }

    return loading && !isStatic ? (
      <div className={cx('loader')} ref={this.loaderRef}>
        <DottedPreloader color={preloaderColor} />
      </div>
    ) : (
      <img src={this.getURL()} onLoad={this.revokeURL} alt={alt} {...rest} />
    );
  }
}

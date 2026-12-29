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
import { deduplicateImageRequest } from './imageRequestDeduplication';
import { normalizeFileTypeForSvg } from './imageBlobCache';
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
    // a static element to show instead of the animated preloader while the image is loading
    placeholder: PropTypes.element,
    preloaderColor: PropTypes.string,
    requestParams: PropTypes.object,
    requestGroup: PropTypes.string,
    lazy: PropTypes.bool,
    // keeps the loaded images to show them again without a request, see createImageCache()
    cache: PropTypes.shape({
      get: PropTypes.func.isRequired,
      set: PropTypes.func.isRequired,
    }),
  };

  static defaultProps = {
    alt: '',
    isStatic: false,
    fallback: null,
    placeholder: null,
    preloaderColor: '',
    requestParams: {},
    requestGroup: '',
    lazy: false,
    cache: null,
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
    this.ownsFileURL = false;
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
    const { cache, isStatic, src } = this.props;
    const cachedURL = isStatic ? undefined : cache?.get(src);
    if (cachedURL === undefined) {
      return false;
    }
    this.isRequested = true;
    if (cachedURL === null) {
      this.showError();
    } else {
      this.showImage(cachedURL);
    }
    return true;
  };

  showError = () => {
    this.disconnectObserver();
    this.setState({ error: true, loading: false });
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
      // the image may have been cached by another component after this one was mounted
      if (this.loadFromCache()) {
        return;
      }
      this.isRequested = true;

      this.setState({
        loading: true,
      });

      // a queued request starts later and may be shared, so it must not depend on the current props
      const { src, cache, requestParams } = this.props;
      const requestFile = (registerCancel) =>
        fetch(src, {
          responseType: 'blob',
          ...requestParams,
          abort: (cancel) => {
            registerCancel(cancel);
          },
        });

      const task = this.props.requestGroup
        ? deduplicateImageRequest(`${this.props.requestGroup}:${src}`, () =>
            enqueueImageRequest(requestFile),
          )
        : runImageRequestImmediately(requestFile);

      this.cancelRequest = task.cancel;
      if (this.props.requestGroup) {
        this.unregisterRequest = registerImageRequest(this.props.requestGroup, task.cancel);
      }

      task.promise
        .then((file) => {
          this.releaseRequest(task.cancel);
          // another image with the same src may have already cached the shared response
          const cachedURL = cache?.get(src) ?? cache?.set(src, file);
          const url = cachedURL ?? URL.createObjectURL(normalizeFileTypeForSvg(file));
          this.showImage(url, !cachedURL);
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
          if (error?.status === 404) {
            cache?.set(src, null);
          }
          this.showError();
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

  showImage = (url, isOwnURL = false) => {
    this.disconnectObserver();
    this.revokeURL();
    this.ownsFileURL = isOwnURL;
    this.setState({ loading: false, fileURL: url, error: false });
  };

  // the cache shares its URLs between images and revokes them itself
  revokeURL = () => {
    if (this.ownsFileURL) {
      URL.revokeObjectURL(this.state.fileURL);
      this.ownsFileURL = false;
    }
  };

  render() {
    const {
      src,
      alt,
      fallback,
      isStatic,
      placeholder,
      preloaderColor,
      requestParams,
      requestGroup,
      lazy,
      cache,
      ...rest
    } = this.props;
    const { loading, error } = this.state;

    if (error && !loading && !isStatic && isValidElement(fallback)) {
      return fallback;
    }

    return loading && !isStatic ? (
      <div className={cx('loader', { 'with-placeholder': placeholder })} ref={this.loaderRef}>
        {placeholder || <DottedPreloader color={preloaderColor} />}
      </div>
    ) : (
      <img src={this.getURL()} onLoad={this.revokeURL} alt={alt} {...rest} />
    );
  }
}

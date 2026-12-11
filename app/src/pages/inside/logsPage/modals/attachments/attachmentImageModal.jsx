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

import { Component } from 'react';
import PropTypes from 'prop-types';
import Parser from 'html-react-parser';
import { injectIntl } from 'react-intl';
import classNames from 'classnames/bind';
import RotateImage from 'common/img/rotate-inline.svg';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { ModalLayout, withModal } from 'components/main/modal';
import { ATTACHMENT_IMAGE_MODAL_ID, isInlineSafeContentType } from 'controllers/log/attachments';
import { messages } from './messages';
import styles from './attachmentImageModal.scss';

const cx = classNames.bind(styles);

@withModal(ATTACHMENT_IMAGE_MODAL_ID)
@injectIntl
export class AttachmentImageModal extends Component {
  static propTypes = {
    data: PropTypes.shape({
      image: PropTypes.string,
      contentType: PropTypes.string,
      fileName: PropTypes.string,
    }).isRequired,
    intl: PropTypes.object.isRequired,
  };

  state = {
    rotationAmount: 0,
  };

  getImageSize = () =>
    this.imageRef?.current
      ? {
          height: this.imageRef.current.clientHeight,
          width: this.imageRef.current.clientWidth,
        }
      : null;

  getRotatedImageStyle = () => {
    const { rotationAmount } = this.state;
    this.initNativeImageSize();
    const imageStyle = {
      transform: this.generateRotationCommand(rotationAmount),
    };

    if (this.nativeImageSize) {
      imageStyle.height =
        (rotationAmount / 90) % 2 === 1
          ? `${this.nativeImageSize.width}px`
          : `${this.nativeImageSize.height}px`;
      if (this.nativeImageSize.width < this.nativeImageSize.height) {
        imageStyle.width =
          (rotationAmount / 90) % 2 === 1
            ? `${this.nativeImageSize.height}px`
            : `${this.nativeImageSize.width}px`;
      }
    }
    return imageStyle;
  };

  initNativeImageSize = () => {
    if (!this.nativeImageSize) {
      this.nativeImageSize = this.getImageSize();
    }
  };

  generateRotationCommand = (amount) => `rotate(${amount}deg)`;

  rotateImageHandler = () => {
    this.setState((state) => ({
      rotationAmount: state.rotationAmount + 90,
    }));
  };

  imageRef = React.createRef();

  renderCustomButton = () => (
    <div className={cx('rotate-button')} onClick={this.rotateImageHandler}>
      <span className={cx('icon')}>{Parser(RotateImage)}</span>
      <span className={cx('text')}>{this.props.intl.formatMessage(messages.rotate)}</span>
    </div>
  );

  renderCancelButton = () => ({
    text: this.props.intl.formatMessage(COMMON_LOCALE_KEYS.CLOSE),
    onClick: (closeModal) => closeModal(),
  });

  render() {
    const {
      intl: { formatMessage },
      data: { image, contentType, fileName },
    } = this.props;
    const imageStyle = this.getRotatedImageStyle();
    const title = fileName || formatMessage(messages.title);
    const imageElement = (
      <img
        ref={this.imageRef}
        className={cx('image-item')}
        style={imageStyle}
        alt="attachment"
        src={image}
      />
    );

    return (
      <ModalLayout
        title={title}
        cancelButton={this.renderCancelButton()}
        customButton={this.renderCustomButton()}
        className={cx('attachment-image-modal')}
      >
        <div className={cx('attachment-modal-content-wrapper')}>
          <div className={cx('attachment-image-wrapper')}>
            {/* An image that is a document itself (SVG) would run in the application origin if
                opened as a page, so it is only shown here. */}
            {isInlineSafeContentType(contentType) ? (
              <a
                href={image}
                target="_blank"
                rel="noopener noreferrer"
                className={cx('attachment-image')}
              >
                {imageElement}
              </a>
            ) : (
              <span className={cx('attachment-image')}>{imageElement}</span>
            )}
          </div>
        </div>
      </ModalLayout>
    );
  }
}

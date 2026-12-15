/*
 * Copyright 2022 EPAM Systems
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

import React from 'react';
import classNames from 'classnames/bind';
import Parser from 'html-react-parser';
import { useIntl } from 'react-intl';
import PropTypes from 'prop-types';
import { isEmpty } from 'es-toolkit/compat';

import { isIconComponent } from 'pages/inside/testCaseLibraryPage/types';

import { Button } from '@reportportal/ui-kit';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { ExternalLink } from 'pages/inside/common/externalLink';

import styles from './emptyStatePage.scss';
import plus from './img/empty-state-inline.svg';
import play from './img/empty-manual-launches-icon-inline.svg';
import bell from './img/notifications-empty-state-inline.svg';
import error from './img/services-empty-state-inline.svg';
import rhombus from './img/quality-gates-empty-inline.svg';
import lines from './img/environments-empty-state-inline.svg';
import branches from './img/product-empty-state-inline.svg';
import docs from './img/test-case-empty-state-inline.svg';
import flag from './img/test-plans-empty-state-inline.svg';
import loop from './img/loop-empty-state-inline.svg';
import plugins from './img/plugins-empty-state-inline.svg';
import dashboards from './img/dashboards-empty-state-inline.svg';
import widgets from './img/widgets-empty-state-inline.svg';

const cx = classNames.bind(styles);

const images = {
  bell,
  error,
  rhombus,
  plus,
  play,
  lines,
  branches,
  docs,
  flag,
  loop,
  plugins,
  dashboards,
  widgets,
};

export const EmptyStatePage = ({
  description = '',
  documentationLink = '',
  title = '',
  containerClassName = '',
  descriptionClassName = '',
  documentationLinkClassName = '',
  handleDocumentationClick = null,
  image = null,
  imageType = 'plus',
  documentationDataAutomationId = 'emptyStatePageDocsLink',
  buttons,
  mainButton = null,
}) => {
  const { formatMessage } = useIntl();

  const renderImage = () => {
    if (!image) return Parser(images[imageType]);

    return typeof image === 'string' ? Parser(image) : image;
  };

  return (
    <div className={cx('container', containerClassName)}>
      <span className={cx('img')}>{renderImage()}</span>
      <span className={cx('title')}>{title}</span>
      <span className={cx('description', descriptionClassName)}>{description}</span>
      {mainButton && <div className={cx('main-button')}>{mainButton}</div>}
      {!isEmpty(buttons) && (
        <div
          className={cx('buttons', {
            'text-buttons-container': buttons.every(({ variant }) => variant === 'text'),
          })}
        >
          {buttons.map(
            ({ name, dataAutomationId, isDisabled, handleButton, icon, variant, isCompact }) => (
              <Button
                disabled={isDisabled}
                adjustWidthOn={isCompact ? 'content' : 'wide-content'}
                onClick={isDisabled ? null : handleButton}
                data-automation-id={dataAutomationId}
                key={name}
                variant={variant}
                {...(icon && { icon: isIconComponent(icon) ? icon : Parser(icon) })}
              >
                {name}
              </Button>
            ),
          )}
        </div>
      )}
      {documentationLink && (
        <ExternalLink
          className={cx('link', documentationLinkClassName)}
          href={documentationLink}
          dataAutomationId={documentationDataAutomationId}
          onClick={handleDocumentationClick}
        >
          {formatMessage(COMMON_LOCALE_KEYS.documentation)}
        </ExternalLink>
      )}
    </div>
  );
};

EmptyStatePage.propTypes = {
  title: PropTypes.string,
  description: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  documentationLink: PropTypes.string,
  containerClassName: PropTypes.string,
  descriptionClassName: PropTypes.string,
  documentationLinkClassName: PropTypes.string,
  handleDocumentationClick: PropTypes.oneOfType([PropTypes.func, PropTypes.instanceOf(null)]),
  image: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  imageType: PropTypes.oneOf([
    'plus',
    'play',
    'rhombus',
    'bell',
    'error',
    'lines',
    'branches',
    'docs',
    'flag',
    'loop',
    'plugins',
    'dashboards',
    'widgets',
  ]),
  documentationDataAutomationId: PropTypes.string,
  buttons: PropTypes.arrayOf(
    PropTypes.shape({
      name: PropTypes.string,
      dataAutomationId: PropTypes.string,
      isDisabled: PropTypes.bool,
      handleButton: PropTypes.func,
      icon: PropTypes.oneOfType([PropTypes.elementType, PropTypes.node]),
      isCompact: PropTypes.bool,
      variant: PropTypes.oneOf(['primary', 'ghost', 'danger', 'text']),
    }),
  ),
  mainButton: PropTypes.node,
};

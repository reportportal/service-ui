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

import { extension as getExtension } from 'mime-types';
import { URLS } from 'common/urls';
import { IMAGE, PLAIN, TXT } from 'common/constants/fileTypes';
import attachment from 'common/img/attachments/attachment.svg';
import {
  FILE_PREVIEWS_MAP,
  FILE_MODAL_IDS_MAP,
  FILE_PATTERNS_MAP,
  FILE_ACTIONS_MAP,
  ALL_ALLOWED,
  MIME_TYPE_TO_EXTENSION_MAP,
} from './constants';

const getAttachmentTypeConfig = (contentType) => contentType?.toLowerCase().split('/') || '';

export const extractExtension = (contentType) => {
  const attachmentTypeConfig = getAttachmentTypeConfig(contentType);

  return (
    getExtension(contentType) ||
    MIME_TYPE_TO_EXTENSION_MAP[contentType] ||
    attachmentTypeConfig[1] ||
    attachmentTypeConfig[0] ||
    ''
  );
};

export const isTextWithJson = (contentType) => {
  const attachmentTypeConfig = getAttachmentTypeConfig(contentType);
  return attachmentTypeConfig[0] === 'text';
};

export const getExtensionFromPattern = (extensionString) =>
  Object.keys(FILE_PATTERNS_MAP).find((key) => !!FILE_PATTERNS_MAP[key].exec(extensionString));

export const getFileIconSource = (item, projectKey, loadThumbnail) => {
  const [fileType, extension] = getAttachmentTypeConfig(item.contentType);
  if (fileType === IMAGE) {
    return URLS.getFileById(projectKey, item.id, loadThumbnail);
  }
  const extensionFromPattern = getExtensionFromPattern(extension || fileType);
  return (
    FILE_PREVIEWS_MAP[extension || fileType] ||
    FILE_PREVIEWS_MAP[extensionFromPattern] ||
    attachment
  );
};

export const getAttachmentModalId = (contentType) => {
  const [fileType, extension] = getAttachmentTypeConfig(contentType);
  const extensionFromPattern = getExtensionFromPattern(extension || fileType);
  return (
    FILE_MODAL_IDS_MAP[fileType === IMAGE ? IMAGE : extension || fileType] ||
    FILE_MODAL_IDS_MAP[extensionFromPattern]
  );
};

export const createAttachment = (item, projectKey) => {
  const isImage = getAttachmentTypeConfig(item.contentType)[0] === IMAGE;

  return {
    id: item.id,
    src: getFileIconSource(item, projectKey),
    thumbnailSrc: isImage ? URLS.getFileById(projectKey, item.id, true) : null,
    alt: item.contentType,
    contentType: item.contentType,
    fileName: item.fileName,
    isImage,
  };
};

export const createAttachmentName = (id, contentType) => {
  const extension = extractExtension(contentType);

  return `attachment_${id}.${extension === PLAIN ? TXT : extension}`;
};

export const isFileActionAllowed = (contentType, action) => {
  const allowedFileTypes = FILE_ACTIONS_MAP[action] || [];

  if (allowedFileTypes === ALL_ALLOWED) {
    return true;
  }

  const [fileType] = getAttachmentTypeConfig(contentType);

  if (fileType === IMAGE) {
    return allowedFileTypes.includes(IMAGE);
  }

  const extension = extractExtension(contentType);
  const extensionFromPattern = getExtensionFromPattern(extension);

  return !!allowedFileTypes.some((type) => type === extension || type === extensionFromPattern);
};

// Content types a browser shows as an image, a media player, a PDF viewer or text when a blob of
// that type is opened as a page. Everything else (HTML, SVG, any XML, unknown types) could run as
// a document in the application origin, so it is opened as plain text instead.
const INLINE_SAFE_TEXT_TYPES = new Set([
  'text/plain',
  'application/json',
  'text/json',
  'text/csv',
  'application/javascript',
  'application/x-javascript',
  'text/javascript',
  'text/css',
]);
const INLINE_SAFE_MEDIA_TYPE = /^(?:image\/(?!svg)|video\/|audio\/)[\w.+-]+$|^application\/pdf$/;
const XML_TYPE_SUFFIX = /\+xml$/;
const CHARSET_VALUE = /^"?([\w.:-]+)"?$/;

const parseContentType = (contentType) => {
  const [essence, ...parameters] = (contentType || '').split(';');
  const charsetParameter = parameters.find((parameter) => /^\s*charset\s*=/i.test(parameter));
  const charsetMatch =
    charsetParameter &&
    CHARSET_VALUE.exec(charsetParameter.slice(charsetParameter.indexOf('=') + 1).trim());

  return {
    mimeType: essence.trim().toLowerCase(),
    charset: charsetMatch ? charsetMatch[1].toLowerCase() : null,
  };
};

const isInlineSafeMediaType = (mimeType) =>
  !XML_TYPE_SUFFIX.test(mimeType) && INLINE_SAFE_MEDIA_TYPE.test(mimeType);

export const isInlineSafeContentType = (contentType) => {
  const { mimeType } = parseContentType(contentType);

  return INLINE_SAFE_TEXT_TYPES.has(mimeType) || isInlineSafeMediaType(mimeType);
};

export const getInlineSafeContentType = (contentType) => {
  const { mimeType, charset } = parseContentType(contentType);

  if (isInlineSafeMediaType(mimeType)) {
    return mimeType;
  }
  const textType = INLINE_SAFE_TEXT_TYPES.has(mimeType) ? mimeType : 'text/plain';

  return charset ? `${textType};charset=${charset}` : textType;
};

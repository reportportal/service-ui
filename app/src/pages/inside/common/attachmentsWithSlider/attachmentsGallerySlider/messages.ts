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

import { defineMessages } from 'react-intl';

export const attachmentsGalleryMessages = defineMessages({
  play: { id: 'AttachmentsGallerySlider.play', defaultMessage: 'Play recording' },
  pause: { id: 'AttachmentsGallerySlider.pause', defaultMessage: 'Pause' },
  seek: { id: 'AttachmentsGallerySlider.seek', defaultMessage: 'Playback position' },
  fullscreen: { id: 'AttachmentsGallerySlider.fullscreen', defaultMessage: 'Full screen' },
  videoError: {
    id: 'AttachmentsGallerySlider.videoError',
    defaultMessage: 'Unable to play this recording. Download it to view it locally.',
  },
  zoomOut: {
    id: 'AttachmentsGallerySlider.zoomOut',
    defaultMessage: 'Zoom out',
  },
  zoomIn: {
    id: 'AttachmentsGallerySlider.zoomIn',
    defaultMessage: 'Zoom in',
  },
  download: {
    id: 'AttachmentsGallerySlider.download',
    defaultMessage: 'Download attachment',
  },
  openInNewTab: {
    id: 'AttachmentsGallerySlider.openInNewTab',
    defaultMessage: 'Open in new tab',
  },
  close: {
    id: 'AttachmentsGallerySlider.close',
    defaultMessage: 'Close',
  },
  previous: {
    id: 'AttachmentsGallerySlider.previous',
    defaultMessage: 'Previous attachment',
  },
  next: {
    id: 'AttachmentsGallerySlider.next',
    defaultMessage: 'Next attachment',
  },
});

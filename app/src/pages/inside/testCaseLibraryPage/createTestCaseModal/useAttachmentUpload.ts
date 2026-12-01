/*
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

import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { projectKeySelector } from 'controllers/project';
import { fetch } from 'common/utils';
import { URLS } from 'common/urls';

export interface AttachmentUploadResponse {
  id: string;
}

export const useAttachmentUpload = () => {
  const projectKey = useSelector(projectKeySelector);

  const uploadAttachment = useCallback(
    (file: File): Promise<AttachmentUploadResponse> => {
      const formData = new FormData();

      formData.append('file', file, file.name);

      return fetch(URLS.tmsAttachmentUpload(projectKey), {
        method: 'POST',
        data: formData,
      });
    },
    [projectKey],
  );

  // Best effort. The backend deletes the attachment even when it is already linked to a test case,
  // so only attachments that are still unsaved may be passed here.
  const deleteAttachment = useCallback(
    (attachmentId: string) => {
      fetch(URLS.tmsAttachmentDownload(projectKey, attachmentId), { method: 'DELETE' }).catch(
        () => undefined,
      );
    },
    [projectKey],
  );

  return {
    uploadAttachment,
    deleteAttachment,
  };
};

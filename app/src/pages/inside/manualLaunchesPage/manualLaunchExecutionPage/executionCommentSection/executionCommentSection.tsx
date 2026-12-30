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

import {
  FC,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  FormEventHandler,
  ChangeEventHandler,
} from 'react';
import { useIntl } from 'react-intl';
import { useDispatch, useSelector } from 'react-redux';
import { useTracking } from 'react-tracking';
import { saveAs } from 'file-saver';
import {
  Button,
  DragAndDropIcon,
  FieldTextFlex,
  FileDropArea,
  PlusIcon,
} from '@reportportal/ui-kit';
import { isEmpty } from 'es-toolkit/compat';

import { createClassnames, fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { MAX_FILE_SIZE } from 'common/constants/fileConstants';
import { useTextareaAutoResize } from 'common/hooks';
import { projectKeySelector } from 'controllers/project';
import {
  updateManualLaunchExecutionCommentAction,
  type TestCaseExecution,
} from 'controllers/manualLaunch';
import { useManualLaunchId } from 'hooks/useTypedSelector';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { useFileAttachments, type AttachedFileData } from 'hooks/useFileAttachments';
import { AttachmentsWithSlider } from 'pages/inside/common/attachmentsWithSlider';
import type { AttachmentWithSlider } from 'pages/inside/common/attachmentsWithSlider/types';

import { messages as statusModalMessages } from '../executionStatusConfirmModal/messages';
import { messages } from '../messages';
import { commonMessages } from 'pages/inside/common/common-messages';
import { MANUAL_LAUNCHES_PAGE_EVENTS } from 'components/main/analytics/events/ga4Events/manualLaunchesPageEvents';

import styles from './executionCommentSection.scss';
import {
  EXECUTION_COMMENT_ACCEPT_MIME_TYPES,
  EXECUTION_COMMENT_MAX_LENGTH,
  EXECUTION_COMMENT_TEXTAREA_MIN_HEIGHT,
} from './constants';
import { fitTextareaHeight } from './utils';

const cx = createClassnames(styles);

export interface ExecutionCommentSectionProps {
  execution: TestCaseExecution;
}

export const ExecutionCommentSection: FC<ExecutionCommentSectionProps> = ({ execution }) => {
  const { formatMessage } = useIntl();
  const { trackEvent } = useTracking();
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const launchId = useManualLaunchId();
  const { canManageExecutions } = useUserPermissions();

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  useTextareaAutoResize(textareaRef);

  const savedComment = execution.executionComment?.comment ?? '';

  const [prevExecutionId, setPrevExecutionId] = useState(execution.id);
  const [comment, setComment] = useState(savedComment);
  const [isSaving, setIsSaving] = useState(false);

  const {
    pendingFiles,
    removedAttachmentIds,
    visibleExistingAttachments,
    pendingFilesData,
    handleFilesAdded: handleFilesAddedFromHook,
    handlePendingRemove,
    handleExistingRemove,
    setPendingFiles,
    setRemovedAttachmentIds,
  } = useFileAttachments({
    resetKey: String(execution.id),
    existingAttachments: execution.executionComment?.attachments ?? [],
    messages,
  });

  // Saved files are shown as previews: the hook keeps the server objects, which carry the file type.
  const savedAttachments = visibleExistingAttachments as AttachmentWithSlider[];

  if (execution.id !== prevExecutionId) {
    setPrevExecutionId(execution.id);
    setComment(savedComment);
  }

  // The field is sized once on mount, when the page width can still change, and it was not resized
  // when the text was set from outside (another execution, Clear). Then the text scrolled under the counter.
  useEffect(() => {
    if (textareaRef.current) {
      fitTextareaHeight(textareaRef.current);
    }
  }, [comment]);

  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) {
      return undefined;
    }

    let width = textarea.clientWidth;
    const resizeObserver = new ResizeObserver(() => {
      if (textarea.clientWidth !== width) {
        width = textarea.clientWidth;
        fitTextareaHeight(textarea);
      }
    });

    resizeObserver.observe(textarea);
    // A late web font changes the line breaks without changing the width.
    document.fonts?.ready.then(() => fitTextareaHeight(textarea)).catch(() => {});

    return () => resizeObserver.disconnect();
  }, []);

  const isDirty = useMemo(() => {
    const savedTrimmed = savedComment.trim();
    const draftTrimmed = comment.trim();
    return (
      draftTrimmed !== savedTrimmed || !isEmpty(pendingFiles) || !isEmpty(removedAttachmentIds)
    );
  }, [comment, pendingFiles, removedAttachmentIds, savedComment]);

  // An attachment change also sends the comment draft: it is announced only if that saves new text.
  const isCommentUnchanged = comment.trim() === savedComment.trim();

  const hasClearableContent = useMemo(() => !isEmpty(comment.trim()), [comment]);

  const handleCommentChange: ChangeEventHandler<HTMLTextAreaElement> = (e) => {
    if (!canManageExecutions) {
      return;
    }
    setComment(e.target.value);
  };

  const handleFilesAdded = (
    filesWithValidation: Parameters<typeof handleFilesAddedFromHook>[0],
  ) => {
    if (!canManageExecutions) {
      return;
    }

    handleFilesAddedFromHook(filesWithValidation);

    if (!launchId || isSaving) return;

    const uniqueFiles = filesWithValidation
      .map((f) => f.file)
      .filter(
        (f) =>
          f.size > 0 &&
          !visibleExistingAttachments.some(
            (a) => a.fileName.toLowerCase() === f.name.toLowerCase(),
          ),
      );

    if (isEmpty(uniqueFiles)) return;
    setIsSaving(true);
    dispatch(
      updateManualLaunchExecutionCommentAction({
        projectKey,
        launchId,
        executionId: execution.id,
        executionStatus: execution.executionStatus,
        comment,
        existingAttachments: execution.executionComment?.attachments ?? [],
        newFiles: uniqueFiles,
        removedAttachmentIds: Array.from(removedAttachmentIds),
        btsTickets: execution.btsTickets,
        skipSuccessNotification: isCommentUnchanged,
        onSuccess: () => {
          trackEvent(MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_SAVE_ATTACHMENTS);
          setPendingFiles([]);
          setRemovedAttachmentIds(new Set());
        },
        onFinally: () => setIsSaving(false),
      }),
    );
  };

  const handleExistingRemoveWithSave = (id: string | number) => {
    if (!canManageExecutions) {
      return;
    }

    handleExistingRemove(id);
    if (!launchId || isSaving) return;
    const nextRemoved = new Set([...removedAttachmentIds, String(id)]);
    setRemovedAttachmentIds(nextRemoved);
    setIsSaving(true);
    dispatch(
      updateManualLaunchExecutionCommentAction({
        projectKey,
        launchId,
        executionId: execution.id,
        executionStatus: execution.executionStatus,
        comment,
        existingAttachments: execution.executionComment?.attachments ?? [],
        newFiles: [],
        removedAttachmentIds: Array.from(nextRemoved),
        btsTickets: execution.btsTickets,
        skipSuccessNotification: isCommentUnchanged,
        onSuccess: () => setRemovedAttachmentIds(new Set()),
        onFinally: () => setIsSaving(false),
      }),
    );
  };

  const handleDownloadFile = useCallback(
    (file: AttachedFileData) => {
      if (file.file) {
        saveAs(file.file, file.fileName);
        return;
      }

      fetch(URLS.tmsAttachmentDownload(projectKey, file.id), { responseType: 'blob' }, true)
        .then((response) => {
          saveAs(response.data as Blob, file.fileName);
        })
        .catch((error) => {
          console.error('Download failed:', error);
        });
    },
    [projectKey],
  );

  const handleClearComment = () => {
    if (!canManageExecutions || isSaving) {
      return;
    }

    setComment('');

    if (!launchId || !savedComment.trim()) {
      return;
    }

    setIsSaving(true);
    dispatch(
      updateManualLaunchExecutionCommentAction({
        projectKey,
        launchId,
        executionId: execution.id,
        executionStatus: execution.executionStatus,
        comment: '',
        existingAttachments: execution.executionComment?.attachments ?? [],
        newFiles: [],
        removedAttachmentIds: [],
        btsTickets: execution.btsTickets,
        onSuccess: () => {
          trackEvent(MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_SAVE_EXECUTION_COMMENT);
        },
        onFinally: () => setIsSaving(false),
      }),
    );
  };

  const handleSubmit: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    if (!canManageExecutions || !launchId || isSaving || !isDirty) return;

    setIsSaving(true);
    dispatch(
      updateManualLaunchExecutionCommentAction({
        projectKey,
        launchId,
        executionId: execution.id,
        executionStatus: execution.executionStatus,
        comment,
        existingAttachments: execution.executionComment?.attachments ?? [],
        newFiles: pendingFiles,
        removedAttachmentIds: Array.from(removedAttachmentIds),
        btsTickets: execution.btsTickets,
        onSuccess: () => {
          trackEvent(MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_SAVE_EXECUTION_COMMENT);
          setPendingFiles([]);
          setRemovedAttachmentIds(new Set());
        },
        onFinally: () => setIsSaving(false),
      }),
    );
  };

  return (
    <section className={cx('execution-comment-section')}>
      <form className={cx('execution-comment-section__form')} onSubmit={handleSubmit}>
        <div className={cx('execution-comment-section__body')}>
          <div className={cx('execution-comment-section__comment-block')}>
            <FieldTextFlex
              ref={textareaRef}
              label={formatMessage(messages.executionCommentTitle)}
              placeholder={formatMessage(statusModalMessages.commentPlaceholder)}
              value={comment}
              onChange={handleCommentChange}
              minHeight={EXECUTION_COMMENT_TEXTAREA_MIN_HEIGHT}
              maxLength={EXECUTION_COMMENT_MAX_LENGTH}
              disabled={isSaving}
              readonly={!canManageExecutions}
              className={cx('execution-comment-section__comment')}
            />
            {canManageExecutions && (
              <div className={cx('execution-comment-section__counter')}>
                {comment.length}/{EXECUTION_COMMENT_MAX_LENGTH}
              </div>
            )}
          </div>
          {canManageExecutions && (
            <div className={cx('execution-comment-section__footer')}>
              <Button
                type="button"
                variant="ghost"
                className={cx('execution-comment-section__clear')}
                disabled={isSaving || !hasClearableContent}
                onClick={handleClearComment}
              >
                {formatMessage(messages.clearExecutionComment)}
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSaving || !isDirty}
                className={cx('execution-comment-section__save')}
              >
                {formatMessage(messages.saveExecutionComment)}
              </Button>
            </div>
          )}
        </div>
        <div className={cx('execution-comment-section__divider')} />
        <div className={cx('execution-comment-section__attachments')}>
          <div className={cx('attachments-file-drop')}>
            <FileDropArea
              variant="overlay"
              maxFileSize={MAX_FILE_SIZE}
              acceptFileMimeTypes={EXECUTION_COMMENT_ACCEPT_MIME_TYPES}
              isDisabled={isSaving || !canManageExecutions}
              onFilesAdded={handleFilesAdded}
              messages={{
                incorrectFileSize: formatMessage(statusModalMessages.incorrectFileSize),
                incorrectFileFormat: formatMessage(statusModalMessages.incorrectFileFormat),
              }}
            >
              {canManageExecutions && (
                <FileDropArea.DropZone
                  className={cx('attachments-block__dropzone')}
                  icon={<div />}
                />
              )}
              <div className={cx('attachments-block__header')}>
                <span className={cx('attachments-block__title')}>
                  {formatMessage(commonMessages.executionAttachments)}
                </span>
                {canManageExecutions && (
                  <div className={cx('attachments-block__add')}>
                    <span className={cx('attachments-block__hint')}>
                      <DragAndDropIcon />
                      <span className={cx('attachments-block__hint-text')}>
                        {formatMessage(statusModalMessages.dropFilesHere)}
                      </span>
                    </span>
                    <FileDropArea.BrowseButton icon={<PlusIcon />}>
                      {formatMessage(statusModalMessages.add)}
                    </FileDropArea.BrowseButton>
                  </div>
                )}
              </div>
              {!isEmpty(savedAttachments) && (
                <AttachmentsWithSlider
                  className={cx('attachments-block__previews')}
                  attachments={savedAttachments}
                  onRemove={
                    canManageExecutions
                      ? (attachment) => handleExistingRemoveWithSave(attachment.id)
                      : undefined
                  }
                  removeButtonLabel={formatMessage(commonMessages.removeAttachment)}
                />
              )}
              {canManageExecutions && !isEmpty(pendingFilesData) && (
                <FileDropArea.AttachedFilesList
                  className={cx('attachments-block__list')}
                  files={pendingFilesData}
                  onRemoveFile={handlePendingRemove}
                  onDownloadFile={handleDownloadFile}
                />
              )}
            </FileDropArea>
          </div>
        </div>
      </form>
    </section>
  );
};

import { EXECUTION_COMMENT_TEXTAREA_MIN_HEIGHT } from './constants';

const TEXTAREA_BORDERS_HEIGHT = 2;

export const getPendingFileId = (file: File, index: number) => `${file.name}-${index}`;

// Grows the comment field to its text, so there is no inner scroll under the symbols counter.
export const fitTextareaHeight = (textarea: HTMLTextAreaElement) => {
  textarea.style.height = `${EXECUTION_COMMENT_TEXTAREA_MIN_HEIGHT}px`;
  textarea.style.height = `${textarea.scrollHeight + TEXTAREA_BORDERS_HEIGHT}px`;
};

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
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

// A text editor on top of CodeMirror replaces a plain textarea when its code is loaded. The user can
// be typing in this textarea already: the cursor or the selection moves to the editor.

export const getTextareaSelection = (textarea) =>
  textarea && document.activeElement === textarea
    ? { start: textarea.selectionStart, end: textarea.selectionEnd }
    : null;

export const restoreEditorSelection = (codeMirror, selection) => {
  if (!selection) {
    return;
  }
  codeMirror.focus();
  codeMirror.setSelection(
    codeMirror.posFromIndex(selection.start),
    codeMirror.posFromIndex(selection.end),
  );
};

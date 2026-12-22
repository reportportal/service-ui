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

import { act, ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { InjectedFormProps } from 'redux-form';

import { mockReactIntl, mockReactTracking } from 'pages/inside/common/testUtils/sectionTestMocks';

import { ImportTestCaseModal } from './importTestCaseModal';

interface ModalButton {
  children: ReactNode;
  disabled: boolean;
  'aria-label'?: string;
}

interface ModalStubProps {
  okButton: ModalButton;
  cancelButton: ModalButton;
  children: ReactNode;
}

let mockIsImportingTestCases = false;

// renders the buttons as the ui-kit modal does, to see what the user sees on them
jest.mock('@reportportal/ui-kit', () => ({
  Modal: ({ okButton, cancelButton, children }: ModalStubProps) => (
    <>
      {children}
      <button
        type="button"
        className="ok-button"
        disabled={okButton.disabled}
        aria-label={okButton['aria-label']}
      >
        {okButton.children}
      </button>
      <button type="button" className="cancel-button" disabled={cancelButton.disabled}>
        {cancelButton.children}
      </button>
    </>
  ),
  BubblesLoader: ({ className, color }: { className?: string; color?: string }) => (
    <div className={`bubbles-loader ${className ?? ''}`} data-color={color} />
  ),
  // the file area and its parts are not under test here
  FileDropArea: Object.assign(() => null, {
    DropZone: () => null,
    BrowseButton: () => null,
    Error: () => null,
    AttachedFilesList: () => null,
  }),
  AddCsvIcon: () => null,
  ExternalLinkIcon: () => null,
}));

jest.mock('react-intl', () => mockReactIntl());

jest.mock('react-tracking', () => mockReactTracking());

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: (selector: () => unknown) => selector(),
}));

jest.mock('controllers/testCase', () => ({ foldersSelector: () => [] }));

jest.mock('controllers/pages', () => ({ urlFolderIdSelector: () => '' }));

jest.mock('controllers/modal', () => ({ hideModalAction: jest.fn(), withModal: () => jest.fn() }));

jest.mock('pages/inside/testCaseLibraryPage/testCaseFolders/modals/folderFormFields', () => ({
  FolderNameField: () => null,
}));

jest.mock(
  'pages/inside/testCaseLibraryPage/testCaseFolders/shared/CreateFolderAutocomplete',
  () => ({ CreateFolderAutocomplete: () => null }),
);

jest.mock('./useImportTestCase', () => ({
  useImportTestCase: () => ({
    isImportingTestCases: mockIsImportingTestCases,
    importTestCases: jest.fn(),
  }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type ModalProps = Parameters<typeof ImportTestCaseModal>[0];

describe('ImportTestCaseModal', () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = () => {
    const props = {
      change: jest.fn(),
      handleSubmit: (handler: unknown) => handler,
      invalid: false,
      data: { folderId: 3 },
    } as unknown as ModalProps & InjectedFormProps;

    act(() => {
      root.render(<ImportTestCaseModal {...props} />);
    });
  };

  const getImportButton = () => container.querySelector<HTMLButtonElement>('.ok-button');

  beforeEach(() => {
    mockIsImportingTestCases = false;
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('shows "Import" on the button while nothing is being imported', () => {
    render();

    expect(getImportButton()?.textContent).toBe('Import');
    expect(getImportButton()?.querySelector('.bubbles-loader')).toBeNull();
  });

  test('shows the same loading state as the Delete modals while test cases are being imported', () => {
    mockIsImportingTestCases = true;
    render();

    const loader = getImportButton()?.querySelector('.bubbles-loader');

    expect(loader?.classList.contains('loading-submit-button')).toBe(true);
    expect(loader?.getAttribute('data-color')).toBe('white');
    expect(getImportButton()?.getAttribute('aria-label')).toBe('Import');
    expect(getImportButton()?.disabled).toBe(true);
    expect(container.querySelector<HTMLButtonElement>('.cancel-button')?.disabled).toBe(true);
  });
});

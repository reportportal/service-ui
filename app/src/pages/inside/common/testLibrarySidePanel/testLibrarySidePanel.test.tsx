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

import { act, ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import { TestCase } from 'types/testCase';

import { PanelActionsContextValue } from './testLibraryPanelContext';
import { TestPlanDropZonesContainer } from './testPlanDropZonesContainer';
import { TestLibrarySidePanel } from './testLibrarySidePanel';

type DropZonesContainerProps = ComponentProps<typeof TestPlanDropZonesContainer>;

const mockOpenModal = jest.fn();
const mockState = {
  testCase: { folders: { data: [{ id: 10, name: 'A', countOfTestCases: 2 }] } },
  testPlan: { activeTestPlan: { id: 7, name: 'Plan' }, testPlanFolders: { content: [] } },
  project: { info: { projectKey: 'project' } },
  modal: { activeModal: null as unknown },
};
let mockPanelActions: PanelActionsContextValue;
let mockDropZonesProps: DropZonesContainerProps;

jest.mock('react-redux', () => ({
  useDispatch: () => jest.fn(),
  useSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));

jest.mock('react-tracking', () => ({
  useTracking: () => ({ trackEvent: jest.fn() }),
}));

jest.mock('common/hooks', () => ({
  useModal: () => ({ openModal: mockOpenModal }),
  useOnClickOutside: jest.fn(),
  useNotification: () => ({ showErrorNotification: jest.fn() }),
}));

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageTestCases: true }),
}));

jest.mock(
  'pages/inside/testPlansPage/testPlanDetailsPage/testPlanFolders/allTestCasesPage',
  () => ({
    AddTestCasesToLaunchModal: () => null,
    ADD_TEST_CASES_TO_LAUNCH_MODAL_KEY: 'addTestCasesToLaunchModal',
  }),
);

jest.mock('./selectableFolderTree/selectableFolderTree', () => {
  const { usePanelActions } = jest.requireActual<typeof import('./testLibraryPanelContext')>(
    './testLibraryPanelContext',
  );

  return {
    SelectableFolderTree: () => {
      mockPanelActions = usePanelActions();
      return null;
    },
  };
});

jest.mock('./draggedItemPreview', () => ({ DraggedItemPreview: () => null }));

jest.mock('./testPlanDropZonesContainer', () => ({
  TestPlanDropZonesContainer: (props: DropZonesContainerProps) => {
    mockDropZonesProps = props;
    return null;
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ADD_TO_TEST_PLAN = 'Add to Test Plan';
const ADD_AND_CREATE_LAUNCH = 'Add & Create Launch';

describe('TestLibrarySidePanel: closes only with its close control', () => {
  let container: HTMLDivElement;
  let root: Root;
  let onAddTestCases: jest.Mock;
  let onClose: jest.Mock;

  const findButton = (text: string) =>
    Array.from(container.querySelectorAll('button')).find((button) => button.textContent === text);

  const selectTestCases = () => {
    act(() => {
      mockPanelActions.updateFolderTestCases(10, {
        testCases: [{ id: 1 }, { id: 2 }] as TestCase[],
      });
      mockPanelActions.toggleTestCasesSelection([1, 2]);
    });
  };

  const renderPanel = () => {
    act(() => {
      root.render(
        <IntlProvider locale="en">
          <TestLibrarySidePanel isOpen onAddTestCases={onAddTestCases} onClose={onClose} />
        </IntlProvider>,
      );
    });
  };

  const pressEscape = () => {
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 27, key: 'Escape' }));
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockState.modal.activeModal = null;
    onAddTestCases = jest.fn().mockResolvedValue([1, 2]);
    onClose = jest.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    renderPanel();
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test.each([
    [ADD_TO_TEST_PLAN, 0],
    [ADD_AND_CREATE_LAUNCH, 1],
  ])('stays open after %s and hides the footer', async (buttonText, launchModals) => {
    selectTestCases();

    await act(async () => {
      findButton(buttonText)?.click();
      await Promise.resolve();
    });

    expect(onAddTestCases).toHaveBeenCalledWith({ testCaseIds: [1, 2] });
    expect(onClose).not.toHaveBeenCalled();
    expect(findButton(ADD_TO_TEST_PLAN)).toBeUndefined();
    expect(mockOpenModal).toHaveBeenCalledTimes(launchModals);
  });

  test('stays open after a drop', async () => {
    await act(async () => {
      await mockDropZonesProps.onAddTestCases({ testCaseIds: [1] });
    });

    expect(onAddTestCases).toHaveBeenCalledWith({ testCaseIds: [1] });
    expect(onClose).not.toHaveBeenCalled();
  });

  test('closes with the close control', () => {
    act(() => {
      container.querySelector<HTMLButtonElement>('button[aria-label="Close panel"]')?.click();
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test.each`
    case                                         | activeModal                            | closeCalls
    ${'closes on Escape'}                        | ${null}                                | ${1}
    ${'stays open on Escape in a modal over it'} | ${{ id: 'addTestCasesToLaunchModal' }} | ${0}
  `('$case', ({ activeModal, closeCalls }: { activeModal: unknown; closeCalls: number }) => {
    mockState.modal.activeModal = activeModal;
    renderPanel();

    pressEscape();

    expect(onClose).toHaveBeenCalledTimes(closeCalls);
  });
});

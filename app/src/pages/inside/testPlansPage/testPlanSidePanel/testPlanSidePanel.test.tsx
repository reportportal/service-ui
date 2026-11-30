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

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import { ExtendedTestCase } from 'types/testCase';
import { TestPlanSidePanel } from './testPlanSidePanel';

const mockUseTestCaseDetails = jest.fn();

jest.mock('react-redux', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: () => ({ payload: { testPlanId: '5' } }),
}));

jest.mock('react-tracking', () => ({
  useTracking: () => ({ trackEvent: jest.fn() }),
}));

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageTestCases: true, canCreateManualLaunch: true }),
}));

jest.mock('common/hooks', () => ({
  useOnClickOutside: jest.fn(),
}));

jest.mock('../testPlanModals', () => ({
  useRemoveTestCasesFromTestPlanModal: () => ({ openModal: jest.fn() }),
}));

jest.mock(
  '../testPlanDetailsPage/testPlanFolders/allTestCasesPage/addTestCasesToLaunchModal',
  () => ({
    useAddTestCasesToLaunchModal: () => ({ openModal: jest.fn() }),
  }),
);

jest.mock('./useTestCaseDetails', () => ({
  useTestCaseDetails: (...args: unknown[]) => mockUseTestCaseDetails(...args) as unknown,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('TestPlanSidePanel', () => {
  let root: Root;

  const render = async (onClose: () => void) => {
    await act(async () => {
      root.render(
        createElement(
          IntlProvider,
          { locale: 'en' },
          createElement(TestPlanSidePanel, {
            testPlan: { id: 7 } as ExtendedTestCase,
            isVisible: true,
            onClose,
          }),
        ),
      );
      await Promise.resolve();
    });
  };

  beforeEach(() => {
    mockUseTestCaseDetails.mockReset();
    root = createRoot(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('a failed details load closes the panel, so the same row can be opened again', async () => {
    mockUseTestCaseDetails.mockReturnValue({
      testCaseDetails: null,
      isLoading: false,
      isFailed: true,
      isManualCovered: false,
    });
    const onClose = jest.fn();

    await render(onClose);

    expect(onClose).toHaveBeenCalled();
  });

  test('a loading panel stays open', async () => {
    mockUseTestCaseDetails.mockReturnValue({
      testCaseDetails: null,
      isLoading: true,
      isFailed: false,
      isManualCovered: false,
    });
    const onClose = jest.fn();

    await render(onClose);

    expect(onClose).not.toHaveBeenCalled();
  });
});

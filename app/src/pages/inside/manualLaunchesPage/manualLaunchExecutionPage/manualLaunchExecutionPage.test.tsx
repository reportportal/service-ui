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

import type { ReactNode } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import { ExecutionStatus } from 'pages/inside/manualLaunchesPage/types';
import {
  activeManualLaunchExecutionSelector,
  isLoadingActiveManualLaunchExecutionSelector,
  manualLaunchFoldersSelector,
} from 'controllers/manualLaunch';
import { projectKeySelector } from 'controllers/project';

import { ManualLaunchExecutionPage } from './manualLaunchExecutionPage';

const mockDispatch = jest.fn();
const mockExecution: Record<string, unknown> = {
  id: 11,
  testCaseId: 22,
  testCaseName: 'Login',
  executionStatus: ExecutionStatus.TO_RUN,
};

const mockSelect = (selector: unknown) => {
  switch (selector) {
    case activeManualLaunchExecutionSelector:
      return mockExecution;
    case isLoadingActiveManualLaunchExecutionSelector:
      return false;
    case manualLaunchFoldersSelector:
      return [];
    case projectKeySelector:
      return 'org.project';
    default:
      return [];
  }
};

jest.mock('controllers/manualLaunch', () => ({
  activeManualLaunchExecutionSelector: jest.fn(),
  isLoadingActiveManualLaunchExecutionSelector: jest.fn(),
  manualLaunchFoldersSelector: jest.fn(),
  MANUAL_SCENARIO_TYPE_TEXT: 'TEXT',
  updateManualLaunchExecutionStatusAction: jest.fn((payload: unknown) => ({
    type: 'UPDATE_STATUS',
    payload,
  })),
}));

jest.mock('controllers/plugins', () => ({ availableBtsIntegrationsSelector: jest.fn() }));
jest.mock('controllers/project', () => ({ projectKeySelector: jest.fn() }));

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: unknown) => mockSelect(selector),
}));

jest.mock('react-tracking', () => ({
  useTracking: () => ({ trackEvent: jest.fn() }),
}));

jest.mock('@reportportal/ui-kit', () => ({
  Button: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  RunManualIcon: () => null,
}));

jest.mock('hooks/useTypedSelector', () => ({
  useProjectDetails: () => ({ organizationSlug: 'org', projectSlug: 'project' }),
  useManualLaunchId: () => '33',
  useManualLaunchById: () => ({ name: 'Launch' }),
  useActiveManualLaunchLoading: () => false,
}));

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageExecutions: true }),
}));

jest.mock('layouts/settingsLayout', () => ({
  SettingsLayout: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
jest.mock('components/main/scrollWrapper', () => ({
  ScrollWrapper: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
jest.mock('pages/inside/common/pageHeaderWithBreadcrumbsAndActions', () => ({
  PageHeaderWithBreadcrumbsAndActions: ({ actions }: { actions?: ReactNode }) => <>{actions}</>,
}));
jest.mock('pages/inside/testPlansPage/pageLoader', () => ({ PageLoader: () => null }));
jest.mock('./executionStatusButtons', () => ({
  ExecutionStatusButtons: () => <div data-testid="status-buttons" />,
}));
jest.mock('./executionStatusDropdown', () => ({ ExecutionStatusDropdown: () => null }));
jest.mock('./textBasedContent', () => ({ TextBasedContent: () => null }));
jest.mock('./stepsBasedContent', () => ({ StepsBasedContent: () => null }));
jest.mock('./executionCommentSection/executionCommentSection', () => ({
  ExecutionCommentSection: () => null,
}));
jest.mock('./LinkedToBTSSection/LinkedToBTSSection', () => ({ LinkedToBTSSection: () => null }));

describe('ManualLaunchExecutionPage', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    mockDispatch.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('saves the execution as In Progress on Run Test, like the side panel does', () => {
    act(() => {
      root.render(
        <IntlProvider locale="en">
          <ManualLaunchExecutionPage />
        </IntlProvider>,
      );
    });

    const runTestButton = container.querySelector('button');
    expect(runTestButton?.textContent).toContain('Run Test');

    act(() => runTestButton?.click());

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'UPDATE_STATUS',
      payload: {
        projectKey: 'org.project',
        launchId: '33',
        executionId: 11,
        status: 'IN_PROGRESS',
      },
    });
    expect(container.querySelector('[data-testid="status-buttons"]')).not.toBeNull();
  });
});

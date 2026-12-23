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

import { act, ComponentType } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';

import { CreateMilestoneModal } from './createMilestoneModal/createMilestoneModal';
import { EditMilestoneModal } from './editMilestoneModal/editMilestoneModal';

const mockModal = jest.fn<null, [Record<string, unknown>]>(() => null);

jest.mock('@reportportal/ui-kit', () => ({
  Modal: (props: Record<string, unknown>) => mockModal(props),
}));

jest.mock('react-intl', () => mockReactIntl());

jest.mock('redux-form', () => ({
  reduxForm:
    () =>
    (Component: ComponentType<Record<string, unknown>>) =>
    (props: Record<string, unknown>) => (
      <Component
        {...props}
        handleSubmit={(fn: unknown) => fn}
        invalid={false}
        dirty={false}
        change={jest.fn()}
      />
    ),
}));

jest.mock('hooks/useModalButtons', () => ({
  useModalButtons: () => ({ okButton: {}, cancelButton: {}, hideModal: jest.fn() }),
}));

jest.mock('./createMilestoneModal/useCreateMilestone', () => ({
  useCreateMilestone: () => ({ isLoading: false, submitMilestone: jest.fn() }),
}));

jest.mock('./editMilestoneModal/useEditMilestone', () => ({
  useEditMilestone: () => ({ isLoading: false, submitMilestone: jest.fn() }),
}));

jest.mock('./milestoneFormModalContent', () => ({
  MilestoneFormModalContent: () => null,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('Create/Edit Milestone modal layout', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    mockModal.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  // The form does not fit a short window: the Modal must scroll its content so the
  // footer buttons stay inside the modal window.
  test.each([
    { name: 'Create', element: <CreateMilestoneModal /> },
    { name: 'Edit', element: <EditMilestoneModal data={buildMilestone(1)} /> },
  ])('$name Milestone modal has scrollable content', ({ element }) => {
    act(() => root.render(element));

    expect(mockModal).toHaveBeenCalled();
    expect(mockModal.mock.calls.at(-1)?.[0]).toEqual(expect.objectContaining({ scrollable: true }));
  });
});

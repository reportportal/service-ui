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

// Shared jest.mock factories for the TestPlanSidePanel tests. The `mock` prefix lets jest.mock
// factories reference them; import this module before the component under test.

export const mockPortalInPlace = () => ({
  ...jest.requireActual<object>('react-dom'),
  createPortal: (node: ReactNode) => node,
});

export const mockTestPlanRouteRedux = () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: () => ({
    organizationSlug: 'org',
    projectSlug: 'project',
    payload: { testPlanId: '3' },
  }),
});

export const mockTestPlanModals = () => ({
  useRemoveTestCasesFromTestPlanModal: () => ({ openModal: jest.fn() }),
});

export const mockAddTestCasesToLaunchModal = () => ({
  useAddTestCasesToLaunchModal: () => ({ openModal: jest.fn() }),
});

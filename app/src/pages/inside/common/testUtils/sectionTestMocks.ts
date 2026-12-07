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

// Shared jest.mock factories for the section-order tests of the test case panels and pages.
// The `mock` prefix lets jest.mock factories reference them; import this module before the
// component under test so the bindings exist when the mocked modules are first required.

export const mockReactIntl = () => ({
  ...jest.requireActual<object>('react-intl'),
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) => defaultMessage,
  }),
});

export const mockReactTracking = () => ({
  useTracking: () => ({ trackEvent: jest.fn() }),
});

export const mockUserPermissions = (permissions: Record<string, boolean>) => ({
  useUserPermissions: () => permissions,
});

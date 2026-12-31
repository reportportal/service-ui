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

import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import { ManualLaunchesEmptyState } from './manualLaunchesEmptyState';

const mockPermissions = { canCreateManualLaunch: true };

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => mockPermissions,
}));
jest.mock('./hooks/useManualLaunchesEmptyStateButtons', () => ({
  useManualLaunchesEmptyStateButtons: () => [
    { name: 'Go to Test Plans', variant: 'text', handleButton: jest.fn() },
    { name: 'Open Test Library', variant: 'text', handleButton: jest.fn() },
  ],
}));

const mockEmptyStateProps = jest.fn();

jest.mock('pages/inside/common/emptyStatePage', () => {
  const { EmptyStatePage } = jest.requireActual('pages/inside/common/emptyStatePage');

  return {
    EmptyStatePage: (props) => {
      mockEmptyStateProps(props);

      return EmptyStatePage(props);
    },
  };
});

const CTA_SELECTOR = '[data-automation-id="emptyStateCreateManualLaunchButton"]';

describe('ManualLaunchesEmptyState', () => {
  let container;
  let root;

  beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    mockPermissions.canCreateManualLaunch = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const render = (props = {}) => {
    act(() => {
      root.render(
        <IntlProvider locale="en">
          <ManualLaunchesEmptyState {...props} />
        </IntlProvider>,
      );
    });
  };

  test('shows the "Create Launch" CTA and the new text to a user who can create launches', () => {
    const onCreateLaunch = jest.fn();

    render({ onCreateLaunch });

    const cta = container.querySelector(CTA_SELECTOR);

    expect(cta).not.toBeNull();
    expect(cta.textContent).toBe('Create Launch');
    expect(container.textContent).toContain(
      'Create a Launch here, or start from a Test Plan or the Test Case Library.',
    );
    expect(container.textContent).toContain('Go to Test Plans');
    expect(container.textContent).toContain('Open Test Library');

    act(() => cta.click());

    expect(onCreateLaunch).toHaveBeenCalledTimes(1);
  });

  test('shows the browser window with the play icon', () => {
    render({ onCreateLaunch: jest.fn() });

    expect(mockEmptyStateProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ imageType: 'play' }),
    );
  });

  test('keeps the links below the CTA', () => {
    render({ onCreateLaunch: jest.fn() });

    const cta = container.querySelector(CTA_SELECTOR);
    const links = [...container.querySelectorAll('button')].filter(
      (button) => button.textContent === 'Go to Test Plans',
    );

    expect(cta.compareDocumentPosition(links[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('shows no CTA to a user who cannot create launches', () => {
    mockPermissions.canCreateManualLaunch = false;

    render({ onCreateLaunch: jest.fn() });

    expect(container.querySelector(CTA_SELECTOR)).toBeNull();
    expect(container.textContent).toContain(
      'Manual Launches will appear here once they are created from a Test Plan or the Test Case Library.',
    );
  });

  test('shows no CTA without a handler', () => {
    render();

    expect(container.querySelector(CTA_SELECTOR)).toBeNull();
  });

  test.each([
    ['who can create launches', true],
    ['who cannot create launches', false],
  ])('shows the Documentation link below the links to a user %s', (_, canCreate) => {
    mockPermissions.canCreateManualLaunch = canCreate;

    render({ onCreateLaunch: jest.fn() });

    const docsLink = container.querySelector('[data-automation-id="emptyStatePageDocsLink"]');
    const lastLink = [...container.querySelectorAll('button')].find(
      (button) => button.textContent === 'Open Test Library',
    );

    expect(docsLink).not.toBeNull();
    expect(docsLink.textContent).toContain('Documentation');
    expect(docsLink.getAttribute('href')).toBe(
      'https://reportportal.io/docs/test-management-system/manual-launches/',
    );
    expect(docsLink.getAttribute('target')).toBe('_blank');
    expect(
      lastLink.compareDocumentPosition(docsLink) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

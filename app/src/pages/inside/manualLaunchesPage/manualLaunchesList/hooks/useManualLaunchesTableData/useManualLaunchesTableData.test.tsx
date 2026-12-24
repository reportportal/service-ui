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

import { act, createElement, Fragment, type MouseEvent, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { MANUAL_LAUNCHES_PAGE_EVENTS } from 'components/main/analytics/events/ga4Events/manualLaunchesPageEvents';

import { RETENTION_POLICY } from 'common/constants/retentionPolicy';

import { useManualLaunchesTableData } from './useManualLaunchesTableData';
import { ManualTestCase } from '../../../types';

interface MockLinkProps {
  to: unknown;
  onClick?: (event: MouseEvent) => void;
  children?: ReactNode;
  className?: string;
  title?: string;
}

const mockTrackEvent = jest.fn();
const mockDispatch = jest.fn();
const mockLink = jest.fn(({ to, onClick, children, className, title }: MockLinkProps) =>
  createElement(
    'a',
    { 'data-to': JSON.stringify(to), href: '#launch', onClick, className, title },
    children,
  ),
);

jest.mock('redux-first-router-link', () => ({
  __esModule: true,
  default: (props: MockLinkProps) => mockLink(props),
}));

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
}));

jest.mock('react-tracking', () => ({
  useTracking: () => ({ trackEvent: mockTrackEvent }),
}));

jest.mock('react-intl', () => ({
  ...jest.requireActual<object>('react-intl'),
  useIntl: () => ({ formatMessage: ({ id }: { id: string }) => id }),
}));

jest.mock('hooks/useTypedSelector', () => ({
  useProjectDetails: () => ({ organizationSlug: 'org', projectSlug: 'project' }),
}));

jest.mock('controllers/pages', () => ({
  MANUAL_LAUNCH_DETAILS_PAGE: 'MANUAL_LAUNCH_DETAILS_PAGE',
}));

// the real ui-kit Tooltip and Popover are kept: the Tooltip wrapper is focusable by default (tabIndex 0)

jest.mock('components/main/absRelTime', () => ({ AbsRelTime: () => null }));

jest.mock('components/statusBar', () => ({
  SegmentStatus: {},
  SegmentedStatusBar: () => null,
}));

jest.mock('../../testRunButton/testRunButton', () => ({ TestRunButton: () => null }));

// the controllers/manualLaunch index pulls in sagas that need the real controllers/pages
jest.mock('controllers/manualLaunch', () =>
  jest.requireActual<object>('controllers/manualLaunch/executionStatusFilter'),
);

jest.mock('../../../useOpenNotExecutedExecutions', () => ({
  useOpenNotExecutedExecutions: () => jest.fn(),
}));

const LAUNCH: ManualTestCase = {
  id: 42,
  displayId: 'ML42',
  count: 1,
  name: 'Regression launch',
  startTime: 0,
  totalTests: 3,
  successTests: 1,
  failedTests: 1,
  inProgressTests: 0,
  skippedTests: 0,
  testsToRun: 1,
};

const setSelectedLaunchId = jest.fn();
const onRowClick = jest.fn();

const IMPORTANT_LAUNCH: ManualTestCase = {
  ...LAUNCH,
  retentionPolicy: RETENTION_POLICY.IMPORTANT,
};

const TableCells = ({ launch = LAUNCH }: { launch?: ManualTestCase }) => {
  const [row] = useManualLaunchesTableData([launch], null, setSelectedLaunchId);
  const { name, count, testRunStatus } = row as unknown as Record<
    'name' | 'count' | 'testRunStatus',
    { component: ReactNode }
  >;

  return createElement(
    Fragment,
    null,
    createElement('div', { id: 'count' }, count.component),
    createElement('div', { id: 'name', onClick: onRowClick }, name.component),
    createElement('div', { id: 'status' }, testRunStatus.component),
  );
};

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const renderCells = (launch?: ManualTestCase) => {
  act(() => {
    root.render(createElement(TableCells, { launch }));
  });
};

const TABBABLE_SELECTOR = 'a[href], button, [tabindex]:not([tabindex="-1"])';

const click = (element: Element | null) => {
  act(() => {
    element?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, button: 0 }));
  });
};

const getStatusTabStops = () =>
  Array.from(container.querySelector('#status')?.querySelectorAll(TABBABLE_SELECTOR) ?? []);

const TOOLTIP_DELAY_MS = 300;
const TOOLTIP_TEXT = [
  'Common.total3',
  'ManualLaunchesPage.notExecutedColumn1',
  'Common.passed50%1',
  'Common.failed50%1',
].join('');

const getTooltip = () => document.body.querySelector('.launch-status-popover');

const fire = (element: Element, type: string, init: MouseEventInit = {}) => {
  act(() => {
    element.dispatchEvent(new window.MouseEvent(type, { bubbles: true, ...init }));
  });
};

// floating-ui positions the open popover asynchronously
const flushPosition = () =>
  act(async () => {
    await Promise.resolve();
  });

const NO_EXECUTIONS_LAUNCH: ManualTestCase = {
  ...LAUNCH,
  totalTests: 0,
  successTests: 0,
  failedTests: 0,
  testsToRun: 0,
};

describe('useManualLaunchesTableData', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  test.each([true, undefined])('passes quickLaunch %s to the row actions', (quickLaunch) => {
    const result: { metaData?: unknown } = {};
    const capture = ([row]: unknown[]) => {
      result.metaData = (row as { metaData: unknown }).metaData;
    };
    const RowMeta = () => {
      capture(useManualLaunchesTableData([{ ...LAUNCH, quickLaunch }], null, setSelectedLaunchId));
      return null;
    };

    act(() => {
      root.render(createElement(RowMeta));
    });

    expect(result.metaData).toEqual({
      id: 42,
      name: 'Regression launch',
      displayId: 'ML42',
      retentionPolicy: undefined,
      quickLaunch,
    });
  });

  test('renders only the launch name as a link to the launch page', () => {
    renderCells();
    const nameCell = container.querySelector('#name');
    const link = nameCell?.querySelector('a');

    expect(nameCell?.firstElementChild).not.toBe(link);
    expect(nameCell?.firstElementChild?.contains(link ?? null)).toBe(true);
    expect(JSON.parse(link?.getAttribute('data-to') ?? '')).toEqual({
      type: 'MANUAL_LAUNCH_DETAILS_PAGE',
      payload: { organizationSlug: 'org', projectSlug: 'project', launchId: '42' },
    });
    expect(link?.textContent).toBe('Regression launch');
    expect(link?.getAttribute('title')).toBe('Regression launch');
    expect(link?.className).toBe('manual-launches-list-table__name-link');
    expect(nameCell?.querySelector('button')).toBeNull();
  });

  test('tracks the click on the launch name and does not open the side panel', () => {
    renderCells();

    click(container.querySelector('#name a'));

    expect(onRowClick).not.toHaveBeenCalled();
    expect(mockTrackEvent).toHaveBeenCalledWith(
      MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_OPEN_LAUNCH_DETAILS,
    );
    expect(setSelectedLaunchId).not.toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  test('opens the side panel, not the launch, on a click in the name cell outside the name', () => {
    renderCells();

    click(container.querySelector('#name')?.firstElementChild ?? null);

    expect(setSelectedLaunchId).toHaveBeenCalledWith(42);
    expect(mockTrackEvent).toHaveBeenCalledWith(
      MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_OPEN_LAUNCH_SIDEBAR,
    );
    expect(mockTrackEvent).not.toHaveBeenCalledWith(
      MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_OPEN_LAUNCH_DETAILS,
    );
  });

  test('keeps opening the side panel from other cells', () => {
    renderCells();

    click(container.querySelector('#count [role="button"]'));

    expect(setSelectedLaunchId).toHaveBeenCalledWith(42);
    expect(mockTrackEvent).toHaveBeenCalledWith(
      MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_OPEN_LAUNCH_SIDEBAR,
    );
  });

  test.each([
    ['Enter on the cell opens the side panel', true],
    ['Enter on the launch name link does not open the side panel', false],
  ])('%s', (_, onCell) => {
    renderCells();
    const cell = container.querySelector('#name')?.firstElementChild;
    const target = onCell ? cell : cell?.querySelector('a');

    act(() => {
      target?.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
    });

    if (onCell) {
      expect(setSelectedLaunchId).toHaveBeenCalledWith(42);
    } else {
      expect(setSelectedLaunchId).not.toHaveBeenCalled();
    }
  });

  test('keeps the star of an IMPORTANT launch outside the link and adds no tab stop for it', () => {
    renderCells(IMPORTANT_LAUNCH);
    const nameCell = container.querySelector('#name');
    const cell = nameCell?.firstElementChild;
    const link = nameCell?.querySelector('a');
    const star = nameCell?.querySelector('.manual-launches-list-table-cell-star-icon');

    expect(cell?.getAttribute('role')).toBe('button');
    // the cell (side panel) and the link (launch page), like the other cells of the row
    expect(Array.from(nameCell?.querySelectorAll(TABBABLE_SELECTOR) ?? [])).toEqual([cell, link]);
    expect(link?.textContent).toBe('Regression launch');
    expect(link?.contains(star ?? null)).toBe(false);

    click(star ?? null);

    expect(setSelectedLaunchId).toHaveBeenCalledWith(42);
    expect(mockTrackEvent).not.toHaveBeenCalledWith(
      MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_OPEN_LAUNCH_DETAILS,
    );
  });

  describe('progress bar tooltip', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('shows the status counts once the pointer rests on the bar for 300 ms', async () => {
      renderCells();
      const [bar] = getStatusTabStops();

      fire(bar, 'mouseover');
      act(() => {
        jest.advanceTimersByTime(200);
      });
      fire(bar, 'mousemove');
      act(() => {
        jest.advanceTimersByTime(299);
      });

      expect(getTooltip()).toBeNull();

      act(() => {
        jest.advanceTimersByTime(1);
      });
      await flushPosition();

      expect(getTooltip()?.textContent).toBe(TOOLTIP_TEXT);
      // rendered in a portal: the sticky page header cannot cover it
      expect(container.contains(getTooltip())).toBe(false);
    });

    test('shows the status counts at once on keyboard focus and hides them on blur', async () => {
      renderCells();
      const [bar] = getStatusTabStops() as HTMLElement[];

      act(() => {
        bar.focus();
      });
      await flushPosition();

      expect(getTooltip()?.textContent).toBe(TOOLTIP_TEXT);
      expect(document.activeElement).toBe(bar);
      expect(document.getElementById(bar.getAttribute('aria-describedby') ?? '')?.role).toBe(
        'tooltip',
      );

      act(() => {
        bar.blur();
      });
      // the popover unmounts after its (zero-length) closing transition
      act(() => {
        jest.runOnlyPendingTimers();
      });

      expect(getTooltip()).toBeNull();
    });

    test.each([
      [
        'the pointer leaves before 300 ms',
        (bar: HTMLElement) => {
          fire(bar, 'mouseover');
          act(() => {
            jest.advanceTimersByTime(150);
          });
          fire(bar, 'mouseout', { relatedTarget: document.body });
        },
      ],
      [
        'a mouse click focuses the bar',
        (bar: HTMLElement) => {
          fire(bar, 'mousedown');
          act(() => {
            bar.focus();
          });
        },
      ],
    ])('does not show the status counts when %s', (_, interact) => {
      renderCells();
      const [bar] = getStatusTabStops() as HTMLElement[];

      interact(bar);
      act(() => {
        jest.advanceTimersByTime(TOOLTIP_DELAY_MS);
      });

      expect(getTooltip()).toBeNull();
    });

    test('opens at once on keyboard focus after a mouse press on the focused bar', async () => {
      renderCells();
      const [bar] = getStatusTabStops() as HTMLElement[];

      act(() => {
        bar.focus();
      });
      await flushPosition();
      // pressed on the focused bar, released elsewhere: no focus event, no mouseup on the bar
      fire(bar, 'mousedown');
      act(() => {
        bar.blur();
      });
      act(() => {
        bar.focus();
      });
      await flushPosition();

      expect(bar.getAttribute('aria-describedby')).not.toBeNull();
    });

    test('stretches the ui-kit popover wrapper over the cell', () => {
      renderCells();
      const [bar] = getStatusTabStops();

      expect(bar.parentElement?.className).toContain('popover-wrapper');
      expect(bar.parentElement?.parentElement?.className).toBe('launch-status-bar-container');
    });

    test.each([
      ['a click', (bar: Element) => click(bar)],
      [
        'Enter',
        (bar: Element) =>
          act(() => {
            bar.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
          }),
      ],
    ])('keeps the bar as the only tab stop of its cell; %s opens the side panel', (_, open) => {
      renderCells();
      const tabStops = getStatusTabStops();

      expect(tabStops).toHaveLength(1);

      open(tabStops[0]);

      expect(setSelectedLaunchId).toHaveBeenCalledWith(42);
    });

    test('has no tooltip for a launch without executions', () => {
      renderCells(NO_EXECUTIONS_LAUNCH);
      const [cell] = getStatusTabStops();

      expect(cell.getAttribute('role')).toBe('button');
      expect(cell.childElementCount).toBe(0);
    });
  });
});

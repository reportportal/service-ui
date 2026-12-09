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
import { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  mockReactIntl,
  mockReactTracking,
  mockUserPermissions,
} from 'pages/inside/common/testUtils/sectionTestMocks';
import { ExecutionStatus } from 'types/testCase';

import { ExecutionSidePanel } from './executionSidePanel';

jest.mock('components/collapsibleSection', () => ({
  CollapsibleSection: ({ title }: { title: string }) => <section data-section={title} />,
}));

jest.mock('@reportportal/ui-kit', () => ({
  ...jest.requireActual<object>('@reportportal/ui-kit'),
  SidePanel: ({ contentComponent }: { contentComponent: ReactNode }) => contentComponent,
  IssueList: ({ issues }: { issues: unknown[] }) => <div data-bts-tickets={issues.length} />,
}));

// ExpandedTextSection measures its text in a layout effect, which the static renderer cannot run
jest.mock('components/fields/expandedTextSection', () => ({
  ExpandedTextSection: ({ text }: { text: string }) => <div>{text}</div>,
}));

jest.mock('pages/inside/common/attachmentsWithSlider', () => ({
  AttachmentsWithSlider: ({ attachments }: { attachments: unknown[] }) => (
    <div data-attachments={attachments.length} />
  ),
}));

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: () => [],
}));

jest.mock('react-intl', () => mockReactIntl());

jest.mock('react-tracking', () => mockReactTracking());

jest.mock('hooks/useTypedSelector', () => ({
  useManualLaunchId: () => 1,
  useProjectDetails: () => ({ organizationSlug: 'org', projectSlug: 'project' }),
}));

jest.mock('hooks/useUserPermissions', () => mockUserPermissions({ canManageExecutions: false }));

let mockExecutionDetails: Record<string, unknown> = {};

jest.mock('./useExecutionDetails', () => ({
  useExecutionDetails: () => ({ isLoading: false, executionDetails: mockExecutionDetails }),
}));

const COMMENT = 'Checked on staging';
const ATTACHMENTS = [{ id: 1, fileName: 'log.txt', fileType: 'text/plain', fileSize: 10 }];
const BTS_TICKETS = [
  { btsProject: 'RP', btsUrl: 'https://bts', pluginName: 'jira', ticketId: 'RP-1', url: 'u' },
];

const renderPanel = ({
  status,
  executionComment,
  btsTickets,
}: {
  status: ExecutionStatus;
  executionComment?: { comment?: string; attachments?: typeof ATTACHMENTS };
  btsTickets?: typeof BTS_TICKETS;
}) => {
  mockExecutionDetails = {
    id: 1,
    testCaseId: 2,
    testCaseName: 'Execution',
    executionStatus: status,
    executionComment,
    btsTickets,
    attributes: [],
    requirements: [],
    manualScenario: { manualScenarioType: 'STEPS', steps: [] },
  };
  const container = document.createElement('div');
  container.innerHTML = renderToStaticMarkup(
    <ExecutionSidePanel executionId={1} onClose={jest.fn()} />,
  );

  return container.querySelector('.content-wrapper');
};

const STATUSES = [ExecutionStatus.PASSED, ExecutionStatus.FAILED];

describe('ExecutionSidePanel execution info block', () => {
  it('shows Tags, Description, Requirements and Scenario in this order', () => {
    const content = renderPanel({ status: ExecutionStatus.TO_RUN, executionComment: {} });

    expect(
      Array.from(content.querySelectorAll('[data-section]')).map((section) =>
        section.getAttribute('data-section'),
      ),
    ).toEqual(['Tags', 'Description', 'Requirements', 'Scenario']);
  });

  describe.each(STATUSES)('%s execution', (status) => {
    it('starts with the test case sections when there is no comment, attachment or BTS ticket', () => {
      const content = renderPanel({
        status,
        executionComment: { comment: '', attachments: [] },
        btsTickets: [],
      });

      expect(content.querySelector('.execution-info')).toBeNull();
      expect(content.firstElementChild.getAttribute('data-section')).toBe('Tags');
      expect(content.textContent).not.toContain('Execution Comment');
      expect(content.textContent).not.toContain('Linked to BTS');
    });

    it('starts with the test case sections when the execution has no comment object', () => {
      const content = renderPanel({ status });

      expect(content.querySelector('.execution-info')).toBeNull();
      expect(content.firstElementChild.getAttribute('data-section')).toBe('Tags');
    });

    it('shows BTS tickets when the execution has no comment object', () => {
      const block = renderPanel({ status, btsTickets: BTS_TICKETS }).querySelector(
        '.execution-info',
      );

      expect(block.textContent).toContain('Linked to BTS');
      expect(block.textContent).not.toContain('Execution Comment');
    });

    it.each`
      case                      | comment    | attachments    | btsTickets     | hasComment | hasAttachments | hasBts
      ${'comment only'}         | ${COMMENT} | ${[]}          | ${undefined}   | ${true}    | ${false}       | ${false}
      ${'attachments only'}     | ${''}      | ${ATTACHMENTS} | ${undefined}   | ${false}   | ${true}        | ${false}
      ${'BTS tickets only'}     | ${''}      | ${[]}          | ${BTS_TICKETS} | ${false}   | ${false}       | ${true}
      ${'comment and BTS'}      | ${COMMENT} | ${[]}          | ${BTS_TICKETS} | ${true}    | ${false}       | ${true}
      ${'attachments and BTS'}  | ${''}      | ${ATTACHMENTS} | ${BTS_TICKETS} | ${false}   | ${true}        | ${true}
      ${'comment, attachments'} | ${COMMENT} | ${ATTACHMENTS} | ${undefined}   | ${true}    | ${true}        | ${false}
      ${'everything'}           | ${COMMENT} | ${ATTACHMENTS} | ${BTS_TICKETS} | ${true}    | ${true}        | ${true}
    `(
      'shows the block above the test case sections with $case',
      ({ comment, attachments, btsTickets, hasComment, hasAttachments, hasBts }) => {
        const content = renderPanel({
          status,
          executionComment: { comment, attachments },
          btsTickets,
        });
        const block = content.querySelector('.execution-info');

        expect(content.firstElementChild).toBe(block);
        expect(block.textContent.includes('Execution Comment')).toBe(hasComment);
        expect(block.textContent.includes(COMMENT)).toBe(hasComment);
        expect(block.textContent.includes('Linked to BTS')).toBe(hasBts);
        expect(block.querySelector('[data-bts-tickets="1"]') !== null).toBe(hasBts);
        expect(block.textContent.includes('Execution attachments 1')).toBe(hasAttachments);
        expect(block.querySelector('[data-attachments="1"]') !== null).toBe(hasAttachments);
      },
    );
  });
});

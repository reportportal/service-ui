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

import { useEffect } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { BubblesLoader, Button } from '@reportportal/ui-kit';
import { createClassnames } from 'common/utils';
import { URLS } from 'common/urls';
import { showModalAction } from 'controllers/modal';
import { activeOrganizationIdSelector } from 'controllers/organization';
import {
  DEMO_DATA_DELETE,
  DEMO_DATA_GENERATE,
  DEMO_JOB_FINAL_STATES,
  demoDataJobSelector,
  demoDataOperationSelector,
  demoDataStatusFailedSelector,
  demoWorldKey,
  demoWorldStatusSelector,
  fetchDemoWorldStatusAction,
  runDemoDataJobAction,
  startDemoDataOperation,
} from 'controllers/demoData';
import { DemoDataConfirmModal } from 'components/demoDataConfirmModal';
import { DemoJobProgress } from 'components/demoJobProgress';
import styles from './organizationDemoDataTab.scss';

const cx = createClassnames(styles);

const messages = defineMessages({
  description: {
    id: 'OrganizationDemoDataTab.description',
    defaultMessage:
      'The demo world adds demo people and projects with demo data to this organization: Quality Hub with the full demo, Getting Started with the quick sample, and Auto-Analyzer. The demo people have no password and get no e-mail. Only administrators see this tab.',
  },
  projects: {
    id: 'OrganizationDemoDataTab.projects',
    defaultMessage: 'Projects',
  },
  people: {
    id: 'OrganizationDemoDataTab.people',
    defaultMessage: 'People',
  },
  willBeCreated: {
    id: 'OrganizationDemoDataTab.willBeCreated',
    defaultMessage: 'Will be created',
  },
  generated: {
    id: 'OrganizationDemoDataTab.generated',
    defaultMessage: 'Generated',
  },
  notDemo: {
    id: 'OrganizationDemoDataTab.notDemo',
    defaultMessage: 'Exists, not demo data',
  },
  blockersHeader: {
    id: 'OrganizationDemoDataTab.blockersHeader',
    defaultMessage: 'The demo world cannot be generated now:',
  },
  generate: {
    id: 'OrganizationDemoDataTab.generate',
    defaultMessage: 'Generate Demo World',
  },
  delete: {
    id: 'OrganizationDemoDataTab.delete',
    defaultMessage: 'Delete Demo World',
  },
  generateConfirm: {
    id: 'OrganizationDemoDataTab.generateConfirm',
    defaultMessage:
      'The demo people and projects listed on the page are created in this organization, and each project gets its demo data. It takes a few minutes; you can leave the page meanwhile.',
  },
  deleteConfirm: {
    id: 'OrganizationDemoDataTab.deleteConfirm',
    defaultMessage:
      'The demo projects and the demo people are deleted. Projects that hold other data than demo data stop the delete, and nothing is deleted then. This cannot be undone.',
  },
  generatedNotification: {
    id: 'OrganizationDemoDataTab.generatedNotification',
    defaultMessage: 'The demo world has been generated',
  },
  deletedNotification: {
    id: 'OrganizationDemoDataTab.deletedNotification',
    defaultMessage: 'The demo world has been deleted',
  },
  notesHeader: {
    id: 'OrganizationDemoDataTab.notesHeader',
    defaultMessage: 'Notes of the last run:',
  },
  statusFailed: {
    id: 'OrganizationDemoDataTab.statusFailed',
    defaultMessage: 'The demo world of the organization could not be read.',
  },
  retry: {
    id: 'OrganizationDemoDataTab.retry',
    defaultMessage: 'Try again',
  },
});

const stateOf = (item) => {
  if (!item.exists) {
    return messages.willBeCreated;
  }
  return item.demo ? messages.generated : messages.notDemo;
};

export const OrganizationDemoDataTab = () => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const store = useStore();
  const orgId = useSelector(activeOrganizationIdSelector);
  const key = demoWorldKey(orgId);
  const status = useSelector((state) => demoWorldStatusSelector(state, orgId));
  const operation = useSelector((state) => demoDataOperationSelector(state, key));
  const job = useSelector((state) => demoDataJobSelector(state, key));
  const statusFailed = useSelector((state) => demoDataStatusFailedSelector(state, key));

  const readStatus = () => {
    if (orgId !== undefined && orgId !== null) {
      dispatch(fetchDemoWorldStatusAction({ orgId }));
    }
  };

  useEffect(() => {
    readStatus();
    // read once per organization
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, orgId]);

  if (!status && statusFailed) {
    return (
      <div className={cx('status-failed')} data-automation-id="demoWorldStatusFailed">
        <span>{formatMessage(messages.statusFailed)}</span>
        <Button variant="text" onClick={readStatus} data-automation-id="demoWorldStatusRetry">
          {formatMessage(messages.retry)}
        </Button>
      </div>
    );
  }

  if (!status) {
    return (
      <div className={cx('loader')}>
        <BubblesLoader />
      </div>
    );
  }

  const projects = status.projects ?? [];
  const people = status.people ?? [];
  const blockers = status.blockers ?? [];
  const hasDemo =
    projects.some((item) => item.exists && item.demo) ||
    people.some((item) => item.exists && item.demo);
  const finishedJob = job && DEMO_JOB_FINAL_STATES.includes(job.state) ? job : null;

  const run = (type, method, successMessage) => {
    const id = startDemoDataOperation(store, key, type);
    if (!id) {
      return;
    }
    dispatch(
      runDemoDataJobAction({
        key,
        id,
        url: URLS.demoWorld(orgId),
        method,
        successMessage: formatMessage(successMessage),
        orgId,
      }),
    );
  };

  const confirm = (title, description, onConfirm, danger) =>
    dispatch(
      showModalAction({
        component: (
          <DemoDataConfirmModal
            title={formatMessage(title)}
            description={formatMessage(description)}
            confirmText={formatMessage(title)}
            onConfirm={onConfirm}
            danger={danger}
          />
        ),
      }),
    );

  return (
    <div className={cx('demo-world-tab')}>
      <p className={cx('description')}>{formatMessage(messages.description)}</p>
      {statusFailed && (
        // the lists below are from the last read that worked and may be out of date
        <div className={cx('status-failed', 'stale')} data-automation-id="demoWorldStatusFailed">
          <span>{formatMessage(messages.statusFailed)}</span>
          <Button variant="text" onClick={readStatus} data-automation-id="demoWorldStatusRetry">
            {formatMessage(messages.retry)}
          </Button>
        </div>
      )}
      <div className={cx('lists')}>
        <div className={cx('list')} data-automation-id="demoWorldProjects">
          <h5 className={cx('list-header')}>{formatMessage(messages.projects)}</h5>
          <ul>
            {projects.map((item) => (
              <li key={item.slug}>
                <span className={cx('name')}>{item.name}</span>
                <span className={cx('state')}>{formatMessage(stateOf(item))}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={cx('list')} data-automation-id="demoWorldPeople">
          <h5 className={cx('list-header')}>{formatMessage(messages.people)}</h5>
          <ul>
            {people.map((item) => (
              <li key={item.email}>
                <span className={cx('name')}>{item.fullName}</span>
                <span className={cx('state')}>{formatMessage(stateOf(item))}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {blockers.length > 0 && (
        <div className={cx('blockers')} data-automation-id="demoWorldBlockers">
          <p>{formatMessage(messages.blockersHeader)}</p>
          <ul>
            {blockers.map((blocker) => (
              <li key={blocker}>{blocker}</li>
            ))}
          </ul>
        </div>
      )}
      <div className={cx('actions')}>
        <Button
          disabled={!!operation || status.generated || blockers.length > 0}
          onClick={() =>
            confirm(messages.generate, messages.generateConfirm, () =>
              run(DEMO_DATA_GENERATE, 'POST', messages.generatedNotification),
            )
          }
          data-automation-id="generateDemoWorld"
        >
          {formatMessage(messages.generate)}
        </Button>
        <Button
          variant="ghost"
          disabled={!!operation || !hasDemo}
          onClick={() =>
            confirm(
              messages.delete,
              messages.deleteConfirm,
              () => run(DEMO_DATA_DELETE, 'DELETE', messages.deletedNotification),
              true,
            )
          }
          data-automation-id="deleteDemoWorld"
        >
          {formatMessage(messages.delete)}
        </Button>
      </div>
      {operation && <DemoJobProgress job={job} className={cx('progress')} />}
      {!operation && finishedJob?.notes?.length > 0 && (
        <div className={cx('notes')} data-automation-id="demoWorldNotes">
          <p>{formatMessage(messages.notesHeader)}</p>
          <ul>
            {finishedJob.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

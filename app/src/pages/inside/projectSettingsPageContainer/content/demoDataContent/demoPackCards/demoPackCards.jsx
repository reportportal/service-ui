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
import classNames from 'classnames/bind';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { useTracking } from 'react-tracking';
import { Button } from '@reportportal/ui-kit';
import { URLS } from 'common/urls';
import { showModalAction } from 'controllers/modal';
import { projectKeySelector } from 'controllers/project';
import { PROJECT_SETTINGS_DEMO_DATA_EVENTS } from 'analyticsEvents/projectSettingsPageEvents';
import {
  DEMO_DATA_DELETE,
  DEMO_DATA_GENERATE,
  DEMO_FULL_PACKS_ENABLED,
  DEMO_PACK_HERO,
  DEMO_PACK_START,
  demoDataJobSelector,
  demoDataOperationSelector,
  demoDataStatusFailedSelector,
  demoDataStatusSelector,
  fetchDemoDataStatusAction,
  runDemoDataJobAction,
  startDemoDataOperation,
} from 'controllers/demoData';
import { DemoDataConfirmModal } from 'components/demoDataConfirmModal';
import { DemoJobProgress } from 'components/demoJobProgress';
import styles from './demoPackCards.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  startTitle: {
    id: 'DemoPackCards.startTitle',
    defaultMessage: 'Quick sample',
  },
  launchesItem: {
    id: 'DemoDataTab.launchesItem',
    defaultMessage: 'Launches with test results',
  },
  dashboardItem: {
    id: 'DemoDataTab.dashboardItem',
    defaultMessage: 'A dashboard with widgets and a filter',
  },
  patternAnalysisItem: {
    id: 'DemoDataTab.patternAnalysisItem',
    defaultMessage: 'A pattern rule that marks known failures',
  },
  testManagementItem: {
    id: 'DemoDataTab.testManagementItem',
    defaultMessage: 'Test management data: test cases, a milestone, a test plan and runs',
  },
  heroTitle: {
    id: 'DemoPackCards.heroTitle',
    defaultMessage: 'Full demo',
  },
  heroTime: {
    id: 'DemoPackCards.heroTime',
    defaultMessage: 'About 1-2 minutes',
  },
  heroLaunchesItem: {
    id: 'DemoPackCards.heroLaunchesItem',
    defaultMessage:
      'Several weeks of launches with logs, screenshots, defect decisions and links to tickets',
  },
  heroDashboardsItem: {
    id: 'DemoPackCards.heroDashboardsItem',
    defaultMessage: 'Dashboards with many widget types and filters',
  },
  heroTestManagementItem: {
    id: 'DemoPackCards.heroTestManagementItem',
    defaultMessage: 'Test management data: a test library, milestones, test plans and runs',
  },
  heroSettingsItem: {
    id: 'DemoPackCards.heroSettingsItem',
    defaultMessage:
      'Changes the project settings: adds 6 defect types and 9 pattern rules, and turns pattern analysis on',
  },
  generate: {
    id: 'DemoPackCards.generate',
    defaultMessage: 'Generate',
  },
  inProject: {
    id: 'DemoPackCards.inProject',
    defaultMessage: 'In the project',
  },
  demoInProject: {
    id: 'DemoPackCards.demoInProject',
    defaultMessage: 'Demo data is in the project',
  },
  replaceWith: {
    id: 'DemoPackCards.replaceWith',
    defaultMessage: 'Replace with {name}',
  },
  oneAtATime: {
    id: 'DemoPackCards.oneAtATime',
    defaultMessage:
      'A project holds one of them at a time. To generate the same one again, delete it first.',
  },
  generateTitle: {
    id: 'DemoPackCards.generateTitle',
    defaultMessage: 'Generate {name}',
  },
  replaceTitle: {
    id: 'DemoPackCards.replaceTitle',
    defaultMessage: 'Replace with {name}',
  },
  heroConfirm: {
    id: 'DemoPackCards.heroConfirm',
    defaultMessage:
      'The full demo changes the project settings: 6 defect types and 9 pattern rules are added, and pattern analysis is turned on. The launches, dashboards and test management data that the project already has stay as they are.',
  },
  replaceConfirm: {
    id: 'DemoPackCards.replaceConfirm',
    defaultMessage: '{current} in the project is deleted first.',
  },
  generated: {
    id: 'DemoPackCards.generated',
    defaultMessage: 'Demo data has been successfully generated',
  },
  patternAnalysisOn: {
    id: 'DemoPackCards.patternAnalysisOn',
    defaultMessage: 'Auto Pattern-Analysis has been turned on in the project',
  },
  statusFailed: {
    id: 'DemoPackCards.statusFailed',
    defaultMessage:
      'The demo data of the project could not be read, so the full demo is not offered yet.',
  },
  statusReadFailed: {
    id: 'DemoPackCards.statusReadFailed',
    defaultMessage: 'The demo data of the project could not be read.',
  },
  retry: {
    id: 'DemoPackCards.retry',
    defaultMessage: 'Try again',
  },
});

// a delete answers only when it ends, so its progress is the delete step until a job says more
const DELETING_JOB = { state: 'RUNNING', step: 'delete' };

const PACKS = [
  {
    name: DEMO_PACK_START,
    title: messages.startTitle,
    items: [
      messages.launchesItem,
      messages.dashboardItem,
      messages.patternAnalysisItem,
      messages.testManagementItem,
    ],
  },
  {
    name: DEMO_PACK_HERO,
    title: messages.heroTitle,
    time: messages.heroTime,
    items: [
      messages.heroLaunchesItem,
      messages.heroDashboardsItem,
      messages.heroTestManagementItem,
      messages.heroSettingsItem,
    ],
  },
];

// the packs the tab shows: the Quick sample only, while the Full demo is hidden
const visiblePacks = () =>
  DEMO_FULL_PACKS_ENABLED ? PACKS : PACKS.filter((pack) => pack.name === DEMO_PACK_START);

const packTitle = (name) => PACKS.find((pack) => pack.name === name)?.title;

// Before the status is read, only the quick sample is offered: the full demo always needs to know what is written.
// Every role that sees the tab (Admin, Manager, Editor) may use both packs, so no role is checked here.
const isOffered = (status, name) => name === DEMO_PACK_START || Boolean(status);

export const DemoPackCards = () => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const store = useStore();
  const { trackEvent } = useTracking();
  const projectKey = useSelector(projectKeySelector);
  // the request and its job live in the store, so they are still known after the page is left and opened again
  const operation = useSelector((state) => demoDataOperationSelector(state, projectKey));
  const job = useSelector((state) => demoDataJobSelector(state, projectKey));
  const status = useSelector((state) => demoDataStatusSelector(state, projectKey));
  const statusFailed = useSelector((state) => demoDataStatusFailedSelector(state, projectKey));
  const successMessage = formatMessage(messages.generated);
  // the Quick sample turns Auto Pattern-Analysis on without a dialog, so it is told after the generation;
  // the Full demo and a replacement say it in their confirmation and end with the success message only
  const infoMessage = formatMessage(messages.patternAnalysisOn);
  const written = status?.pack ?? null;

  useEffect(() => {
    dispatch(fetchDemoDataStatusAction({ projectKey, successMessage, infoMessage }));
    // read once per project; the message is the same text on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, projectKey]);

  const generate = (name, replace) => {
    // the project of the request, also when another project is open by the time it ends
    const requestProjectKey = projectKey;
    const id = startDemoDataOperation(store, requestProjectKey, DEMO_DATA_GENERATE);
    if (!id) {
      return;
    }
    // the Quick sample has no dialog, so its GA4 event goes with the request; the Full demo and Replace send
    // theirs (77, 78) on the click that opens the dialog
    if (name === DEMO_PACK_START && !replace) {
      trackEvent(PROJECT_SETTINGS_DEMO_DATA_EVENTS.CLICK_GENERATE_DATA_IN_DEMO_DATA_TAB);
    }
    dispatch(
      runDemoDataJobAction({
        key: requestProjectKey,
        id,
        url: URLS.generateDemoPack(requestProjectKey, name, replace),
        method: 'POST',
        successMessage,
        infoMessage: name === DEMO_PACK_START && !replace ? infoMessage : '',
      }),
    );
  };

  const onGenerate = (name) => {
    // without the Full demo there is nothing to replace: the button is off while demo data is in the project
    const replace = DEMO_FULL_PACKS_ENABLED && Boolean(written) && written !== name;
    if (name !== DEMO_PACK_HERO && !replace) {
      generate(name, false);
      return;
    }
    // GA4 events 77 (Replace) and 78 (Full demo): on the click that opens the dialog, not on the confirmation
    trackEvent(
      replace
        ? PROJECT_SETTINGS_DEMO_DATA_EVENTS.clickReplaceInDemoDataTab(name)
        : PROJECT_SETTINGS_DEMO_DATA_EVENTS.CLICK_GENERATE_FULL_DEMO_IN_DEMO_DATA_TAB,
    );
    const nameText = formatMessage(packTitle(name));
    const description = [
      replace &&
        formatMessage(messages.replaceConfirm, { current: formatMessage(packTitle(written)) }),
      name === DEMO_PACK_HERO && formatMessage(messages.heroConfirm),
    ]
      .filter(Boolean)
      .join(' ');
    const title = formatMessage(replace ? messages.replaceTitle : messages.generateTitle, {
      name: nameText,
    });
    dispatch(
      showModalAction({
        component: (
          <DemoDataConfirmModal
            title={title}
            description={description}
            confirmText={title}
            // checked again on confirm: another request may have started while the modal was open
            onConfirm={() => generate(name, replace)}
          />
        ),
      }),
    );
  };

  const buttonText = (name) => {
    if (written === name) {
      return formatMessage(messages.inProject);
    }
    if (written && !DEMO_FULL_PACKS_ENABLED) {
      // the pack in the project is not shown, so the button names no pack
      return formatMessage(messages.demoInProject);
    }
    if (written) {
      return formatMessage(messages.replaceWith, { name: formatMessage(packTitle(name)) });
    }
    return formatMessage(messages.generate);
  };

  return (
    <div className={cx('demo-pack-cards')}>
      <div className={cx('cards')}>
        {visiblePacks().map((pack) => {
          const offered = isOffered(status, pack.name);
          return (
            <div
              key={pack.name}
              className={cx('card', { written: written === pack.name })}
              data-automation-id={`demoPack-${pack.name}`}
            >
              <div className={cx('card-header')}>
                <h5 className={cx('card-title')}>{formatMessage(pack.title)}</h5>
                {pack.time && <span className={cx('card-time')}>{formatMessage(pack.time)}</span>}
              </div>
              <ul className={cx('card-list')}>
                {pack.items.map((item) => (
                  <li key={item.id}>{formatMessage(item)}</li>
                ))}
              </ul>
              <div className={cx('card-actions')}>
                <Button
                  onClick={() => onGenerate(pack.name)}
                  disabled={
                    !!operation ||
                    !offered ||
                    written === pack.name ||
                    (Boolean(written) && !DEMO_FULL_PACKS_ENABLED)
                  }
                  variant={pack.name === DEMO_PACK_START ? 'primary' : 'ghost'}
                  data-automation-id={`generateDemoPack-${pack.name}`}
                >
                  {buttonText(pack.name)}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      {DEMO_FULL_PACKS_ENABLED && (
        <p className={cx('note')}>{formatMessage(messages.oneAtATime)}</p>
      )}
      {statusFailed && !operation && (
        <div className={cx('status-failed')} data-automation-id="demoDataStatusFailed">
          <span>
            {formatMessage(
              // the full demo waits for a status only when none was read before
              DEMO_FULL_PACKS_ENABLED && !status
                ? messages.statusFailed
                : messages.statusReadFailed,
            )}
          </span>
          <Button
            variant="text"
            onClick={() =>
              dispatch(fetchDemoDataStatusAction({ projectKey, successMessage, infoMessage }))
            }
            data-automation-id="demoDataStatusRetry"
          >
            {formatMessage(messages.retry)}
          </Button>
        </div>
      )}
      {operation?.type === DEMO_DATA_GENERATE && (
        <DemoJobProgress job={job} className={cx('progress')} />
      )}
      {operation?.type === DEMO_DATA_DELETE && (
        <DemoJobProgress job={job ?? DELETING_JOB} className={cx('progress')} />
      )}
    </div>
  );
};

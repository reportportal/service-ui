/*
 * Copyright 2020 EPAM Systems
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

import { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { defineMessages, useIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { useTracking } from 'react-tracking';
import { Button } from '@reportportal/ui-kit';
import DemoNoData from 'common/img/demo_no_data.svg';
import { URLS } from 'common/urls';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { showModalAction } from 'controllers/modal';
import { projectKeySelector } from 'controllers/project';
import {
  DEMO_DATA_GENERATE,
  DEMO_PACK_START,
  demoDataJobSelector,
  demoDataOperationSelector,
  fetchDemoDataStatusAction,
  runDemoDataJobAction,
  startDemoDataOperation,
} from 'controllers/demoData';
import { DEMO_JOB_DONE } from 'controllers/demoData/constants';
import { LAUNCHES_EMPTY_STATE_EVENTS } from 'analyticsEvents/launchesPageEvents';
import { DemoDataConfirmModal } from 'components/demoDataConfirmModal';
import { DemoJobProgress } from 'components/demoJobProgress';
import styles from './launchesEmptyState.scss';

const cx = classNames.bind(styles);

export const QUICK_START_GUIDE_URL = 'https://reportportal.io/blog/quick-start-guide/';
export const OWN_INTEGRATION_URL = 'https://reportportal.io/docs/integrations/test-frameworks/';

const messages = defineMessages({
  noDataTitle: {
    id: 'LaunchesEmptyState.noDataTitle',
    defaultMessage: 'You have no data',
  },
  descriptionWithGenerate: {
    id: 'LaunchesEmptyState.descriptionWithGenerate',
    defaultMessage:
      'To get started, read the <guide>Quick start guide</guide>, <integration>Set up Own Integration</integration> or generate demo data',
  },
  description: {
    id: 'LaunchesEmptyState.description',
    defaultMessage:
      'To get started, read the <guide>Quick start guide</guide> or <integration>Set up Own Integration</integration>',
  },
  generateButton: {
    id: 'LaunchesEmptyState.generateButton',
    defaultMessage: 'Generate Demo Data',
  },
  // draft text of US-LAUN-ALV-007, open point 5: waits for the product owner's approval
  confirmText: {
    id: 'LaunchesEmptyState.confirmText',
    defaultMessage:
      'Demo data will be added to this project. Not only launches are created: a filter, a dashboard with widgets, ' +
      'a pattern rule, and test management data (folders, test cases, a milestone, a test plan, and test runs) are ' +
      'added too, and Auto Pattern-Analysis is turned on in the project. The names of the demo entities start with ' +
      '"Demo". The data that the project already has is not changed.',
  },
  confirmButton: {
    id: 'LaunchesEmptyState.confirmButton',
    defaultMessage: 'Generate',
  },
  generated: {
    id: 'LaunchesEmptyState.generated',
    defaultMessage: 'Demo data has been successfully generated',
  },
});

// What the Launches page shows when the project has no launches: where to start, and the Quick sample for the roles
// that may write demo data
export const LaunchesEmptyState = ({ onGenerated }) => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const store = useStore();
  const { trackEvent } = useTracking();
  const { canSeeDemoData } = useUserPermissions();
  const projectKey = useSelector(projectKeySelector);
  // the request and its job live in the store, as on the Demo Data tab
  const operation = useSelector((state) => demoDataOperationSelector(state, projectKey));
  const job = useSelector((state) => demoDataJobSelector(state, projectKey));
  const previousOperation = useRef(operation);
  const viewTracked = useRef(false);

  useEffect(() => {
    // once per display of the empty state, also when React runs the effect twice
    if (!viewTracked.current) {
      viewTracked.current = true;
      trackEvent(LAUNCHES_EMPTY_STATE_EVENTS.VIEW_EMPTY_STATE);
    }
  }, [trackEvent]);

  useEffect(() => {
    // after a reload the store knows no job: the status read follows a running one again, so its progress is shown,
    // the button is disabled and the launches are reloaded when it is done
    if (canSeeDemoData) {
      dispatch(
        fetchDemoDataStatusAction({
          projectKey,
          successMessage: formatMessage(messages.generated),
        }),
      );
    }
    // read once per project; the message is the same text on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, projectKey, canSeeDemoData]);

  useEffect(() => {
    // a generation of this project has ended, also one started before the page was opened again or on the Demo Data
    // tab: the launches it wrote are shown when it is done
    const previous = previousOperation.current;
    previousOperation.current = operation;
    if (
      previous?.type === DEMO_DATA_GENERATE &&
      operation?.id !== previous.id &&
      job?.state === DEMO_JOB_DONE
    ) {
      onGenerated();
    }
  }, [operation, job, onGenerated]);

  const generate = () => {
    // the project of the request, also when another project is open by the time it ends
    const requestProjectKey = projectKey;
    const id = startDemoDataOperation(store, requestProjectKey, DEMO_DATA_GENERATE);
    if (!id) {
      return;
    }
    dispatch(
      runDemoDataJobAction({
        key: requestProjectKey,
        id,
        url: URLS.generateDemoPack(requestProjectKey, DEMO_PACK_START, false),
        method: 'POST',
        successMessage: formatMessage(messages.generated),
      }),
    );
  };

  const onGenerateClick = () => {
    trackEvent(LAUNCHES_EMPTY_STATE_EVENTS.CLICK_GENERATE_DEMO_DATA);
    dispatch(
      showModalAction({
        component: (
          <DemoDataConfirmModal
            title={formatMessage(messages.generateButton)}
            description={formatMessage(messages.confirmText)}
            confirmText={formatMessage(messages.confirmButton)}
            // checked again on confirm: another request may have started while the modal was open
            onConfirm={generate}
          />
        ),
      }),
    );
  };

  const link = (href, automationId) => (chunks) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-automation-id={automationId}
      onClick={() => trackEvent(LAUNCHES_EMPTY_STATE_EVENTS.clickLink(href))}
    >
      {chunks}
    </a>
  );

  return (
    <div className={cx('launches-empty-state')} data-automation-id="launchesEmptyState">
      <img src={DemoNoData} alt="" />
      <h5 className={cx('no-data-title')}>{formatMessage(messages.noDataTitle)}</h5>
      <p className={cx('description')}>
        {formatMessage(canSeeDemoData ? messages.descriptionWithGenerate : messages.description, {
          guide: link(QUICK_START_GUIDE_URL, 'quickStartGuideLink'),
          integration: link(OWN_INTEGRATION_URL, 'ownIntegrationLink'),
        })}
      </p>
      {canSeeDemoData && (
        <div className={cx('generate')}>
          <Button
            onClick={onGenerateClick}
            disabled={!!operation}
            data-automation-id="generateDemoDataButton"
          >
            {formatMessage(messages.generateButton)}
          </Button>
          {operation?.type === DEMO_DATA_GENERATE && (
            <DemoJobProgress job={job} className={cx('progress')} />
          )}
        </div>
      )}
    </div>
  );
};

LaunchesEmptyState.propTypes = {
  onGenerated: PropTypes.func,
};

LaunchesEmptyState.defaultProps = {
  onGenerated: () => {},
};

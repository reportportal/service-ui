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

import PropTypes from 'prop-types';
import { defineMessages, useIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { BubblesLoader } from '@reportportal/ui-kit';
import styles from './demoJobProgress.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  queued: {
    id: 'DemoJobProgress.queued',
    defaultMessage: 'Waiting for the server to start',
  },
  started: {
    id: 'DemoJobProgress.started',
    defaultMessage: 'Starting',
  },
  delete: {
    id: 'DemoJobProgress.delete',
    defaultMessage: 'Deleting the demo data that is in the project',
  },
  settings: {
    id: 'DemoJobProgress.settings',
    defaultMessage: 'Writing the project settings',
  },
  library: {
    id: 'DemoJobProgress.library',
    defaultMessage: 'Writing the test library',
  },
  launches: {
    id: 'DemoJobProgress.launches',
    defaultMessage: 'Writing launches: {done} of {total}',
  },
  dashboards: {
    id: 'DemoJobProgress.dashboards',
    defaultMessage: 'Writing the dashboards',
  },
  tms: {
    id: 'DemoJobProgress.tms',
    defaultMessage: 'Writing milestones, test plans and runs',
  },
  other: {
    id: 'DemoJobProgress.other',
    defaultMessage: 'Working: {step}',
  },
  hint: {
    id: 'DemoJobProgress.hint',
    defaultMessage: 'You can leave the page, the work goes on.',
  },
});

// the steps the server reports, by name; other names (the world's) are shown as they are
const STEP_MESSAGES = {
  delete: messages.delete,
  settings: messages.settings,
  library: messages.library,
  dashboards: messages.dashboards,
  tms: messages.tms,
};

// stepMessages: messages that replace the default label of a step, by step name
export const describeDemoJob = (formatMessage, job, stepMessages = {}) => {
  if (!job || job.state === 'QUEUED') {
    return formatMessage(messages.queued);
  }
  if (!job.step) {
    return formatMessage(messages.started);
  }
  if (job.step === 'launches' && job.launchesTotal > 0) {
    return formatMessage(messages.launches, {
      done: job.launchesDone,
      total: job.launchesTotal,
    });
  }
  const message = stepMessages[job.step] ?? STEP_MESSAGES[job.step];
  return message ? formatMessage(message) : formatMessage(messages.other, { step: job.step });
};

// The progress of a running demo data job: a loader with the current step
export const DemoJobProgress = ({ job, className, stepMessages }) => {
  const { formatMessage } = useIntl();
  return (
    <div className={cx('demo-job-progress', className)} data-automation-id="demoJobProgress">
      <BubblesLoader className={cx('loader')} />
      <div>
        <div className={cx('step')}>{describeDemoJob(formatMessage, job, stepMessages)}</div>
        <div className={cx('hint')}>{formatMessage(messages.hint)}</div>
      </div>
    </div>
  );
};
DemoJobProgress.propTypes = {
  job: PropTypes.shape({
    state: PropTypes.string,
    step: PropTypes.string,
    launchesDone: PropTypes.number,
    launchesTotal: PropTypes.number,
  }),
  className: PropTypes.string,
  stepMessages: PropTypes.objectOf(
    PropTypes.shape({ id: PropTypes.string, defaultMessage: PropTypes.string }),
  ),
};
DemoJobProgress.defaultProps = {
  job: null,
  className: '',
  stepMessages: {},
};

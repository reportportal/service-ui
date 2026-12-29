/*
 * Copyright 2022 EPAM Systems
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

import React from 'react';
import PropTypes from 'prop-types';
import { defineMessages, useIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { Button } from '@reportportal/ui-kit';
import {
  NOTIFICATION_TYPES,
  showDefaultErrorNotification,
  showErrorNotification,
  showNotification,
} from 'controllers/notification';
import { useTracking } from 'react-tracking';
import { PROJECT_SETTINGS_DEMO_DATA_EVENTS } from 'analyticsEvents/projectSettingsPageEvents';
import { projectKeySelector } from 'controllers/project';
import {
  DEMO_DATA_GENERATE,
  demoDataOperationSelector,
  finishDemoDataOperationAction,
  setDemoDataKeptAction,
  startDemoDataOperation,
} from 'controllers/demoData';
import styles from './generateDemoDataBlock.scss';
import { LabeledPreloader } from '../../elements';

const cx = classNames.bind(styles);

const messages = defineMessages({
  mobileHint: {
    id: 'GenerateDemoDataBlock.mobileHint',
    defaultMessage: 'You can generate data only on desktop view.',
  },
  generateButtonTitle: {
    id: 'GenerateDemoDataBlock.generateButtonTitle',
    defaultMessage: 'Generate Demo Data',
  },
  preloaderInfo: {
    id: 'GenerateDemoDataBlock.preloaderInfoNewText',
    defaultMessage:
      'Please wait, Data generation has been started and it might take several minutes.',
  },
  generateDemoDataSuccess: {
    id: 'GenerateDemoDataBlock.generateDemoDataSuccess',
    defaultMessage: 'Demo data has been successfully generated',
  },
  patternAnalysisOn: {
    id: 'GenerateDemoDataBlock.patternAnalysisOn',
    defaultMessage: 'Auto Pattern-Analysis has been turned on in the project',
  },
});

export const GenerateDemoDataBlock = ({ className, onSuccess, onGenerate, children }) => {
  const { formatMessage } = useIntl();
  const projectKey = useSelector(projectKeySelector);
  // the request lives in the store, so it is still known after the page is left and opened again
  const operation = useSelector((state) => demoDataOperationSelector(state, projectKey));
  const store = useStore();
  const dispatch = useDispatch();
  const { trackEvent } = useTracking();
  const isGenerating = operation?.type === DEMO_DATA_GENERATE;

  const generateDemoData = () => {
    // the project of the request, also when another project is open by the time it ends
    const requestProjectKey = projectKey;
    const id = startDemoDataOperation(store, requestProjectKey, DEMO_DATA_GENERATE);
    if (!id) {
      return;
    }
    onGenerate();

    trackEvent(PROJECT_SETTINGS_DEMO_DATA_EVENTS.CLICK_GENERATE_DATA_IN_DEMO_DATA_TAB);

    fetch(URLS.generateDemoData(requestProjectKey), { method: 'POST', data: {} })
      .then(() => {
        dispatch(setDemoDataKeptAction({ projectKey: requestProjectKey, kept: [] }));
        onSuccess();
        dispatch(
          showNotification({
            message: formatMessage(messages.generateDemoDataSuccess),
            type: NOTIFICATION_TYPES.SUCCESS,
          }),
        );
        // generation turns Auto Pattern-Analysis on in the project
        dispatch(
          showNotification({
            message: formatMessage(messages.patternAnalysisOn),
            type: NOTIFICATION_TYPES.INFO,
          }),
        );
      })
      .catch((error) => {
        // 409: the demo data is in the project already, and the server's message says what to do
        if (error?.status === 409 && error.message) {
          dispatch(showErrorNotification({ message: error.message }));
        } else {
          dispatch(showDefaultErrorNotification(error));
        }
      })
      .finally(() => {
        dispatch(finishDemoDataOperationAction({ projectKey: requestProjectKey, id }));
      });
  };
  return (
    <div className={cx('generate-data-block', className)}>
      <div className={cx('actions')}>
        <Button onClick={generateDemoData} disabled={!!operation}>
          {formatMessage(messages.generateButtonTitle)}
        </Button>
        {children && <div className={cx('extra-actions')}>{children}</div>}
      </div>
      {isGenerating && (
        <div className={cx('progress')}>
          <LabeledPreloader text={formatMessage(messages.preloaderInfo)} />
        </div>
      )}
    </div>
  );
};
GenerateDemoDataBlock.propTypes = {
  className: PropTypes.string,
  onSuccess: PropTypes.func,
  onGenerate: PropTypes.func,
  children: PropTypes.node,
};

GenerateDemoDataBlock.defaultProps = {
  className: '',
  onSuccess: () => {},
  onGenerate: () => {},
  children: null,
};

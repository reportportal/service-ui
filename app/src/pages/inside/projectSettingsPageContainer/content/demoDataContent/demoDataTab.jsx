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

import classNames from 'classnames/bind';
import React, { useState } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { GenerateDemoDataBlock } from './generateDemoDataBlock';
import { DeleteDemoDataBlock } from './deleteDemoDataBlock';
import styles from './demoDataTab.scss';
import { Layout } from '../layout';

const cx = classNames.bind(styles);

const messages = defineMessages({
  description: {
    id: 'DemoDataTab.description',
    defaultMessage:
      'Demo data will help you to get familiar with the functionality of ReportPortal. Several entities will be created and will serve you as an example.',
  },
  descriptionHeader: {
    id: 'DemoDataTab.descriptionHeader',
    defaultMessage: 'The system will generate the following data:',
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
    defaultMessage: 'A pattern rule, with pattern analysis turned on for the project',
  },
  testManagementItem: {
    id: 'DemoDataTab.testManagementItem',
    defaultMessage: 'Test management data: test cases, a milestone, a test plan and runs',
  },
  generatedOnceNote: {
    id: 'DemoDataTab.generatedOnceNote',
    defaultMessage: 'Demo data is generated once. To generate it again, delete it first.',
  },
  keptHeader: {
    id: 'DemoDataTab.keptHeader',
    defaultMessage: 'These objects were kept, because other data still uses them:',
  },
});

export const DemoDataTab = () => {
  const { formatMessage } = useIntl();
  const [keptItems, setKeptItems] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  return (
    <Layout description={formatMessage(messages.description)}>
      <h5 className={cx('description-header')}>{formatMessage(messages.descriptionHeader)}</h5>
      <ul className={cx('description-list')}>
        <li>{formatMessage(messages.launchesItem)}</li>
        <li>{formatMessage(messages.dashboardItem)}</li>
        <li>{formatMessage(messages.patternAnalysisItem)}</li>
        <li>{formatMessage(messages.testManagementItem)}</li>
      </ul>
      <p className={cx('warning-message-description')}>
        {formatMessage(messages.generatedOnceNote)}
      </p>
      <GenerateDemoDataBlock
        onSuccess={() => setKeptItems([])}
        onBusyChange={setIsGenerating}
        disabled={isDeleting}
      >
        <DeleteDemoDataBlock
          onDelete={setKeptItems}
          onBusyChange={setIsDeleting}
          disabled={isGenerating}
        />
      </GenerateDemoDataBlock>
      {keptItems.length > 0 && (
        <div className={cx('kept-block')} data-automation-id="keptDemoData">
          <p className={cx('kept-header')}>{formatMessage(messages.keptHeader)}</p>
          <ul className={cx('kept-list')}>
            {keptItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </Layout>
  );
};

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
import React from 'react';
import { useSelector } from 'react-redux';
import { defineMessages, useIntl } from 'react-intl';
import { DemoPackCards } from './demoPackCards';
import { DeleteDemoDataBlock } from './deleteDemoDataBlock';
import styles from './demoDataTab.scss';
import { projectKeySelector } from 'controllers/project';
import { demoDataKeptSelector } from 'controllers/demoData';
import { Layout } from '../layout';

const cx = classNames.bind(styles);

const messages = defineMessages({
  description: {
    id: 'DemoDataTab.description',
    defaultMessage:
      'Demo data will help you to get familiar with the functionality of ReportPortal. Several entities will be created and will serve you as an example. Names of demo entities start with "Demo".',
  },
  keptHeader: {
    id: 'DemoDataTab.keptHeader',
    defaultMessage: 'These objects were kept, because other data still uses them:',
  },
});

export const DemoDataTab = () => {
  const { formatMessage } = useIntl();
  const projectKey = useSelector(projectKeySelector);
  const keptItems = useSelector((state) => demoDataKeptSelector(state, projectKey));

  return (
    <Layout description={formatMessage(messages.description)}>
      <DemoPackCards />
      <div className={cx('delete-block')}>
        <DeleteDemoDataBlock />
      </div>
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

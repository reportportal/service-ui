/*
 * Copyright 2019 EPAM Systems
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
import { FormattedMessage } from 'react-intl';
import { useEllipsisTitle } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';

import styles from './launchInfoBlock.scss';

const cx = createClassnames(styles);

interface LaunchInfoBlockProps {
  launchName: string;
  issueType?: ReactNode;
}

export const LaunchInfoBlock = ({ launchName, issueType = null }: LaunchInfoBlockProps) => {
  const { ref, title } = useEllipsisTitle<HTMLParagraphElement>(launchName);

  return (
    <div className={cx('info-block')}>
      <p ref={ref} title={title}>
        <FormattedMessage id="TestsTableWidget.header.launchName" defaultMessage="Launch name" />:{' '}
        <span className={cx('info-block-launch-name')}>{launchName}</span>
      </p>
      {issueType && (
        <p>
          <FormattedMessage id="TestsTableWidget.header.basedOn" defaultMessage="Based on" />:{' '}
          <span className={cx('info-block-launch-name')}>{issueType}</span>
        </p>
      )}
    </div>
  );
};

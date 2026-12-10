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

import { useIntl } from 'react-intl';
import Parser from 'html-react-parser';

import { copyToClipboard, createClassnames } from 'common/utils';
import IconDuplicate from 'common/img/duplicate-inline.svg';
import { commonMessages } from 'pages/inside/common/common-messages';

import { messages } from './messages';

import styles from './testCaseIdMetaItem.scss';

const cx = createClassnames(styles);

interface TestCaseIdMetaItemProps {
  testCaseBusinessId: string;
  className?: string;
  labelClassName?: string;
  valueClassName?: string;
}

export const TestCaseIdMetaItem = ({
  testCaseBusinessId,
  className,
  labelClassName,
  valueClassName,
}: TestCaseIdMetaItemProps) => {
  const { formatMessage } = useIntl();

  const handleCopyId = () => {
    copyToClipboard(testCaseBusinessId).catch((error) => {
      console.error('Failed to copy ID:', error);
    });
  };

  return (
    <div className={cx('test-case-id', className)}>
      <span className={labelClassName}>{formatMessage(messages.id)}</span>
      <span className={valueClassName}>{testCaseBusinessId}</span>
      <button
        type="button"
        className={cx('test-case-id__copy')}
        onClick={handleCopyId}
        aria-label={formatMessage(commonMessages.copyId)}
        data-automation-id="copy-test-case-id"
      >
        {Parser(IconDuplicate)}
      </button>
    </div>
  );
};

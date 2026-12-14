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
import { useEllipsisTitle } from '@reportportal/ui-kit';
import { createClassnames } from 'common/utils';
import styles from './count.scss';

const cx = createClassnames(styles);

interface CountProps {
  count: number;
  total: number;
}

export const Count = ({ count, total }: CountProps) => {
  const { formatMessage } = useIntl();
  const of = formatMessage({ id: 'Common.of', defaultMessage: 'of' });
  const { ref, title } = useEllipsisTitle<HTMLDivElement>(`${count} ${of} ${total}`);

  return (
    <div className={cx('count')} ref={ref} title={title}>
      {count} {of} {total}
    </div>
  );
};

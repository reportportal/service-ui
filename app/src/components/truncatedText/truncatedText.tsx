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

import { useEffect, useState, type ComponentProps } from 'react';
import { Tooltip } from '@reportportal/ui-kit';

import { MODAL_POPUP_Z_INDEX } from 'common/constants/zIndex';
import { createClassnames } from 'common/utils';

import styles from './truncatedText.scss';

const cx = createClassnames(styles);

interface TruncatedTextProps {
  text: string;
  className?: string;
  placement?: ComponentProps<typeof Tooltip>['placement'];
}

/**
 * One line of text cut with an ellipsis. Only when the text is cut, it shows the full text
 * in the Design System tooltip (instead of the native `title`). The tooltip wrapper takes no tab stop,
 * so the text can sit inside a link or a button.
 */
export const TruncatedText = ({ text, className, placement = 'top' }: TruncatedTextProps) => {
  const [textElement, setTextElement] = useState<HTMLSpanElement | null>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    if (!textElement) {
      return undefined;
    }

    const updateIsTruncated = () =>
      setIsTruncated(textElement.scrollWidth > textElement.clientWidth);

    updateIsTruncated();

    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const resizeObserver = new ResizeObserver(updateIsTruncated);

    resizeObserver.observe(textElement);

    return () => resizeObserver.disconnect();
  }, [textElement, text]);

  const content = (
    <span ref={setTextElement} className={cx('truncated-text', className)}>
      {text}
    </span>
  );

  if (!isTruncated) {
    return content;
  }

  return (
    <Tooltip
      content={text}
      placement={placement}
      wrapperTabIndex={-1}
      // above popovers and modals, so the full text of a cut menu item is not hidden behind its menu
      zIndex={MODAL_POPUP_Z_INDEX}
      wrapperClassName={cx('truncated-text__tooltip-wrapper')}
      portalRoot={document.getElementById('tooltip-root') ?? undefined}
    >
      {content}
    </Tooltip>
  );
};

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

import { useCallback, useEffect, useRef, useState } from 'react';

export const TOOLTIP_REST_DELAY = 300;

/**
 * Open state of a tooltip that opens when the pointer has rested on its trigger for
 * TOOLTIP_REST_DELAY ms (every move restarts the wait) or at once on keyboard focus,
 * and closes when the pointer leaves or the focus moves away.
 */
export const useRestingHoverTooltip = () => {
  const [isOpened, setIsOpened] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const isPointerDownRef = useRef(false);

  const clearTimer = useCallback(() => {
    clearTimeout(timerRef.current);
  }, []);

  const close = useCallback(() => {
    clearTimer();
    setIsOpened(false);
  }, [clearTimer]);

  const restartTimer = useCallback(() => {
    if (isOpened) {
      return;
    }

    clearTimer();
    timerRef.current = setTimeout(() => setIsOpened(true), TOOLTIP_REST_DELAY);
  }, [isOpened, clearTimer]);

  useEffect(() => clearTimer, [clearTimer]);

  return {
    isOpened,
    // the popover may only close the tooltip (Escape, outside click); it opens from the trigger
    onOpenedChange: (opened: boolean) => {
      if (!opened) {
        close();
      }
    },
    triggerProps: {
      onMouseEnter: restartTimer,
      onMouseMove: restartTimer,
      onMouseLeave: close,
      onMouseDown: () => {
        isPointerDownRef.current = true;
      },
      onMouseUp: () => {
        isPointerDownRef.current = false;
      },
      // a click also focuses the trigger: only keyboard focus opens the tooltip at once
      onFocus: () => {
        if (!isPointerDownRef.current) {
          clearTimer();
          setIsOpened(true);
        }

        isPointerDownRef.current = false;
      },
      // a mouse button pressed on the focused bar and released elsewhere leaves the flag set
      onBlur: () => {
        isPointerDownRef.current = false;
        close();
      },
    },
  };
};

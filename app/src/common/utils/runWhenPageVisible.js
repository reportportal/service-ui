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
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

/**
 * Runs the callback at once when the page is visible, otherwise as soon as the user returns to the
 * tab. For polling: nobody looks at a hidden tab, so its requests only load the server.
 *
 * @returns {Function} cancels the callback which has not run yet
 */
export const runWhenPageVisible = (callback) => {
  if (!document.hidden) {
    callback();
    return () => {};
  }

  const handleVisibilityChange = () => {
    if (!document.hidden) {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      callback();
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);

  return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
};

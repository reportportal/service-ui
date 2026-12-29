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

import { readMessageFiles } from 'react-intl-translations-manager';
import { config } from './config';

/**
 * Reads the extracted messages as one list, one entry per id, sorted by id.
 *
 * An id with two different English texts can only have one translation, so one of the two places
 * would be translated wrongly: that is an error. Repeating an id with the same text is allowed.
 *
 * Sorting keeps the output the same on every OS. The whitelists are written in the order messages
 * are read, and babel-plugin-react-intl names some of its files differently on Windows.
 */
export const provideExtractedMessages = () => {
  const usagesById = new Map();

  readMessageFiles(config.messagesDirectory).forEach(({ path, descriptors }) => {
    descriptors.forEach(({ id, defaultMessage }) => {
      usagesById.set(id, [...(usagesById.get(id) || []), { path, defaultMessage }]);
    });
  });

  const conflicts = [...usagesById].filter(([, usages]) =>
    usages.some(({ defaultMessage }) => defaultMessage !== usages[0].defaultMessage),
  );

  if (conflicts.length) {
    const details = conflicts.flatMap(([id, usages]) => [
      id,
      ...usages.map(
        ({ path, defaultMessage }) => `    ${JSON.stringify(defaultMessage)} in ${path}`,
      ),
    ]);

    throw new Error(`Message ids with different defaultMessage values:\n${details.join('\n')}`);
  }

  const descriptors = [...usagesById.keys()]
    // Not localeCompare: its order depends on the machine's locale. Ids are unique, so never equal
    .sort((a, b) => (a < b ? -1 : 1))
    .map((id) => ({ id, defaultMessage: usagesById.get(id)[0].defaultMessage }));

  return [{ path: config.messagesDirectory, descriptors }];
};

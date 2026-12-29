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

import manageTranslations from 'react-intl-translations-manager';
import { config } from './config';
import { provideExtractedMessages } from './provideExtractedMessages';

const problems = [];

manageTranslations({
  ...config,
  overrideCoreMethods: {
    provideExtractedMessages,
    // Replaces the default reporter, which also rewrites the locale files: a check must not
    reportLanguage: ({ languageFilename, report }) => {
      ['added', 'untranslated', 'deleted'].forEach((type) => {
        report[type].forEach(({ key }) => problems.push(`${languageFilename}: ${type} ${key}`));
      });
    },
  },
});

if (problems.length) {
  throw new Error(
    `Localization is in an unstable state, run "npm run manage:translations":\n${problems.join('\n')}`,
  );
}

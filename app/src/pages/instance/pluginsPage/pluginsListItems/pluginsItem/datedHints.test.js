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

import { createIntl } from 'react-intl';
import be from '../../../../../../localization/translated/be.json';
import es from '../../../../../../localization/translated/es.json';
import ru from '../../../../../../localization/translated/ru.json';
import uk from '../../../../../../localization/translated/uk.json';
import zh from '../../../../../../localization/translated/zh.json';

// The row hints put the date inside a sentence. In ru and uk the short date ends with its own
// period ("20 дек. 2026 г."), so a template with "{date}." would print two of them.
const LOCALES = { be, es, ru, uk, zh };
const DATED_HINTS = ['PluginItem.blockedHint', 'PluginItem.removedHint'];
// the date the row formats: pluginsItem uses day numeric, month short, year numeric
const WHEN = Date.UTC(2026, 11, 20, 12);
const SHORT_DATE = { day: 'numeric', month: 'short', year: 'numeric' };

describe('dated row hints', () => {
  Object.entries(LOCALES).forEach(([locale, messages]) => {
    DATED_HINTS.forEach((id) => {
      test(`${locale} ${id} has no double full stop after the date`, () => {
        const intl = createIntl({ locale, messages, onError: () => {} });
        const text = intl.formatMessage(
          { id, defaultMessage: id },
          { date: intl.formatDate(WHEN, SHORT_DATE) },
        );

        expect(messages[id]).toBeDefined();
        expect(text).not.toMatch(/\.\./);
      });
    });
  });
});

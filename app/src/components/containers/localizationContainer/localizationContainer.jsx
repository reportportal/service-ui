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

import { cloneElement, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { IntlProvider } from 'react-intl';
import { langSelector } from 'controllers/lang';
import { flattenedExtensionMessagesSelector } from 'controllers/plugins/uiExtensions/localization';
import { loadCoreMessages } from 'common/constants/coreMessages';
import { polyfillLocales } from 'common/polyfills';

const localesReadyPromise = polyfillLocales();

export const LocalizationContainer = ({ children }) => {
  const selectedLang = useSelector(langSelector);
  const extensionMessages = useSelector(flattenedExtensionMessagesSelector);
  // the current language stays on the page until the messages of the selected one are loaded
  const [{ lang, coreMessages }, setLocale] = useState({ lang: null, coreMessages: {} });

  useEffect(() => {
    let isSelected = true;
    const showMessages = (messages) => {
      if (isSelected) {
        setLocale({ lang: selectedLang, coreMessages: messages });
      }
    };
    Promise.all([loadCoreMessages(selectedLang), localesReadyPromise])
      .then(([messages]) => showMessages(messages))
      // the page is shown with the default messages
      .catch(() => showMessages({}));

    return () => {
      isSelected = false;
    };
  }, [selectedLang]);

  // Final catalog: core first, then extension messages on top.
  const messages = useMemo(
    () => ({ ...coreMessages, ...extensionMessages }),
    [coreMessages, extensionMessages],
  );

  if (!lang) {
    return <div />;
  }

  return (
    <IntlProvider defaultLocale={lang === 'be' ? 'be' : 'en'} locale={lang} messages={messages}>
      {cloneElement(children, { key: lang })}
    </IntlProvider>
  );
};
LocalizationContainer.propTypes = {
  children: PropTypes.node,
};
LocalizationContainer.defaultProps = {
  children: null,
};

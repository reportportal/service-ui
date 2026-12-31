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

import PropTypes from 'prop-types';
// all the highlight.js grammars, so this file is loaded only on demand
import HighlighterWithAllLanguages from 'react-syntax-highlighter';
import { atomOneDarkReasonable, atomOneLight } from 'react-syntax-highlighter/dist/esm/styles/hljs';

export const SyntaxHighlighter = ({ isDark, ...rest }) => (
  <HighlighterWithAllLanguages style={isDark ? atomOneDarkReasonable : atomOneLight} {...rest} />
);
SyntaxHighlighter.propTypes = {
  isDark: PropTypes.bool,
};
SyntaxHighlighter.defaultProps = {
  isDark: false,
};

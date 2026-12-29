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
import { createLazyComponent } from 'components/containers/lazyComponent';

// the frame of the highlighted block, so only the colors of the tokens appear later
const PLAIN_CODE_STYLE = { display: 'block', overflowX: 'auto', padding: '0.5em' };
const LIGHT_COLORS = { color: '#383a42', background: '#fafafa' };
const DARK_COLORS = { color: '#abb2bf', background: '#282c34' };

const PlainCode = ({ children, customStyle, isDark }) => (
  <pre style={{ ...PLAIN_CODE_STYLE, ...(isDark ? DARK_COLORS : LIGHT_COLORS), ...customStyle }}>
    {children}
  </pre>
);
PlainCode.propTypes = {
  children: PropTypes.string,
  customStyle: PropTypes.object,
  isDark: PropTypes.bool,
};
PlainCode.defaultProps = {
  children: '',
  customStyle: {},
  isDark: false,
};

// The text is readable without the colors, so it is shown while the highlighter is loading and when
// it is not loaded
export const LazySyntaxHighlighter = createLazyComponent(
  () => import('./syntaxHighlighter').then(({ SyntaxHighlighter }) => SyntaxHighlighter),
  { Fallback: PlainCode, ErrorFallback: PlainCode },
);

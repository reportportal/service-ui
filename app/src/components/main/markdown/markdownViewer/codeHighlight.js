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

import lowlight from 'lowlight/lib/core';
import bash from 'react-syntax-highlighter/dist/cjs/languages/hljs/bash';
import cpp from 'react-syntax-highlighter/dist/cjs/languages/hljs/cpp';
import csharp from 'react-syntax-highlighter/dist/cjs/languages/hljs/csharp';
import css from 'react-syntax-highlighter/dist/cjs/languages/hljs/css';
import diff from 'react-syntax-highlighter/dist/cjs/languages/hljs/diff';
import dockerfile from 'react-syntax-highlighter/dist/cjs/languages/hljs/dockerfile';
import gherkin from 'react-syntax-highlighter/dist/cjs/languages/hljs/gherkin';
import go from 'react-syntax-highlighter/dist/cjs/languages/hljs/go';
import groovy from 'react-syntax-highlighter/dist/cjs/languages/hljs/groovy';
import ini from 'react-syntax-highlighter/dist/cjs/languages/hljs/ini';
import java from 'react-syntax-highlighter/dist/cjs/languages/hljs/java';
import javascript from 'react-syntax-highlighter/dist/cjs/languages/hljs/javascript';
import json from 'react-syntax-highlighter/dist/cjs/languages/hljs/json';
import kotlin from 'react-syntax-highlighter/dist/cjs/languages/hljs/kotlin';
import markdown from 'react-syntax-highlighter/dist/cjs/languages/hljs/markdown';
import php from 'react-syntax-highlighter/dist/cjs/languages/hljs/php';
import python from 'react-syntax-highlighter/dist/cjs/languages/hljs/python';
import ruby from 'react-syntax-highlighter/dist/cjs/languages/hljs/ruby';
import scss from 'react-syntax-highlighter/dist/cjs/languages/hljs/scss';
import sql from 'react-syntax-highlighter/dist/cjs/languages/hljs/sql';
import typescript from 'react-syntax-highlighter/dist/cjs/languages/hljs/typescript';
import xml from 'react-syntax-highlighter/dist/cjs/languages/hljs/xml';
import yaml from 'react-syntax-highlighter/dist/cjs/languages/hljs/yaml';

// highlight.js tokenizes synchronously, so bigger blocks are rendered without highlighting
export const MAX_HIGHLIGHTED_LENGTH = 20000;
const MAX_CACHED_BLOCKS = 100;

const GRAMMARS = {
  bash,
  cpp,
  csharp,
  css,
  diff,
  dockerfile,
  gherkin,
  go,
  groovy,
  ini,
  java,
  javascript,
  json,
  kotlin,
  markdown,
  php,
  python,
  ruby,
  scss,
  sql,
  typescript,
  xml,
  yaml,
};

const ALIASES = {
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  yml: 'yaml',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  py: 'python',
  html: 'xml',
  htm: 'xml',
  xhtml: 'xml',
  svg: 'xml',
  'c++': 'cpp',
  cs: 'csharp',
  'c#': 'csharp',
  golang: 'go',
  kt: 'kotlin',
  kts: 'kotlin',
  rb: 'ruby',
  md: 'markdown',
  feature: 'gherkin',
  docker: 'dockerfile',
  patch: 'diff',
  toml: 'ini',
  properties: 'ini',
};

const SUPPORTED_LANGUAGES = Object.keys(GRAMMARS);

SUPPORTED_LANGUAGES.forEach((name) => lowlight.registerLanguage(name, GRAMMARS[name]));

// Returns the grammar name for a fenced block language, or null when the language is not supported
export const resolveHighlightLanguage = (language) => {
  const name = ALIASES[language] || language;

  return SUPPORTED_LANGUAGES.includes(name) ? name : null;
};

const highlightCache = new Map();

// Token trees are cached, so a block mounted again (log rows on scroll) is not tokenized again
const highlight = (language, code) => {
  const key = `${language}\n${code}`;
  if (highlightCache.has(key)) {
    return highlightCache.get(key);
  }
  const result = lowlight.highlight(language, code);
  if (highlightCache.size >= MAX_CACHED_BLOCKS) {
    highlightCache.delete(highlightCache.keys().next().value);
  }
  highlightCache.set(key, result);

  return result;
};

// Passed to SyntaxHighlighter instead of the default one: only supported languages are listed,
// and auto-detection over all grammars is never run
export const highlightAstGenerator = {
  listLanguages: () => SUPPORTED_LANGUAGES,
  highlight,
  highlightAuto: (code) => ({ value: [{ type: 'text', value: code }] }),
};

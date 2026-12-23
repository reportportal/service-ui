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

// Renders markdownSupport.json into markdownShowcase.md, the page people and AI agents read.
// The test keeps the committed page equal to this output.

const fence = (text) => {
  const longestRun = Math.max(0, ...(text.match(/`+/g) || []).map((run) => run.length));
  return '`'.repeat(Math.max(3, longestRun + 1));
};

// tag names in titles are code, so that a page renderer does not apply them
const title = (text) => text.replace(/<[^>]+>/g, (tag) => `\`${tag}\``);
const cell = (text) => title(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');

export const renderShowcase = (support) => {
  const lines = [
    '# Markdown in ReportPortal',
    '',
    '<!-- Generated from markdownSupport.json by markdownSupport.test.jsx. Do not edit by hand. -->',
    '',
    support.about,
    '',
    '## Where markdown is rendered',
    '',
    '| Where | Markdown |',
    '|---|---|',
    ...support.surfaces.map((surface) => `| ${surface.name} | ${cell(surface.markdown)} |`),
    '',
    '## Results',
    '',
    '| Result | Meaning |',
    '|---|---|',
    ...Object.entries(support.results).map(([result, meaning]) => `| \`${result}\` | ${meaning} |`),
    '',
    '## Summary',
    '',
    '| Feature | Id | Result |',
    '|---|---|---|',
  ];
  support.groups.forEach((group) =>
    group.features.forEach((feature) =>
      lines.push(`| ${cell(feature.title)} | \`${feature.id}\` | \`${feature.result}\` |`),
    ),
  );
  support.groups.forEach((group) => {
    lines.push('', `## ${group.title}`, '');
    if (group.about) {
      lines.push(title(group.about), '');
    }
    group.features.forEach((feature) => {
      const marks = fence(feature.example);
      lines.push(
        `### ${title(feature.title)}`,
        '',
        `Id: \`${feature.id}\`. Result: \`${feature.result}\`.${feature.note ? ` ${title(feature.note)}` : ''}`,
        '',
        `${marks}markdown`,
        feature.example,
        marks,
        '',
      );
    });
  });

  return `${lines.join('\n').replace(/\n+$/, '')}\n`;
};

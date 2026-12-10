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

import { TEMPLATE_CSV_CONTENT, TEMPLATE_FILE_NAME } from './importTemplate';

const ORIGINAL_HEADER =
  'summary,description,priority,preconditions,requirements,test steps,expected result';
const ORIGINAL_EXAMPLE_ROW =
  '"Verify login","User can sign in with valid credentials","HIGH","User exists","REQ-001","Open login page","Login page is displayed"';

const [header, exampleRow] = TEMPLATE_CSV_CONTENT.split('\n');
const columns = header.split(',');
const exampleValues = exampleRow.slice(1, -1).split('","');

describe('Test Case import template', () => {
  it('keeps the file name', () => {
    expect(TEMPLATE_FILE_NAME).toBe('test-case-import-template.csv');
  });

  it('contains the header row and one example row', () => {
    expect(TEMPLATE_CSV_CONTENT.split('\n')).toHaveLength(2);
  });

  it.each([
    ['header', header, ORIGINAL_HEADER],
    ['example row', exampleRow, ORIGINAL_EXAMPLE_ROW],
  ])('keeps the existing columns of the %s unchanged', (_, actual, original) => {
    expect(actual.startsWith(`${original},`)).toBe(true);
  });

  it('has a value for every column in the example row', () => {
    expect(exampleValues).toHaveLength(columns.length);
  });

  it('has a labels column with two labels separated by a semicolon', () => {
    const labels = exampleValues[columns.indexOf('labels')];

    expect(columns).toContain('labels');
    expect(labels.split(';')).toEqual(['smoke', 'regression']);
  });
});

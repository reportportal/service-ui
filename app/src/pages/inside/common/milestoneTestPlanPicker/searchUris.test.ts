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

import { getMilestonesSearchUri } from './getMilestonesSearchUri';
import { getTestPlansSearchUri } from './getTestPlansSearchUri';

const getParams = (uri: string) => new URLSearchParams(uri.split('?')[1]);

describe.each([
  {
    name: 'getTestPlansSearchUri',
    getUri: (search: string) => getTestPlansSearchUri('project', 7, search),
    path: '/tms/test-plan',
    sort: ['createdAt,desc'],
  },
  {
    name: 'getMilestonesSearchUri',
    getUri: (search: string) => getMilestonesSearchUri('project', search),
    path: '/tms/milestone',
    sort: ['completed,asc', 'startDate,desc'],
  },
])('$name', ({ getUri, path, sort }) => {
  test('requests the first page in the list order', () => {
    const uri = getUri('');
    const params = getParams(uri);

    expect(uri.split('?')[0]).toContain(path);
    expect(params.getAll('sort')).toEqual(sort);
    expect(params.get('limit')).toBe('50');
    expect(params.get('offset')).toBe('0');
    expect(params.has('filter.cnt.name')).toBe(false);
  });

  test('adds the name filter when searching', () => {
    expect(getParams(getUri('smoke')).get('filter.cnt.name')).toBe('smoke');
  });
});

test('getTestPlansSearchUri lists only the plans of the chosen milestone', () => {
  const params = getParams(getTestPlansSearchUri('project', 7, ''));

  expect(params.get('filter.eq.milestoneId')).toBe('7');
  expect(params.has('filter.ex.milestoneId')).toBe(false);
});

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

import { enqueueReorderRequest, moveTestCases } from './useReorderTestCases';

describe('moveTestCases', () => {
  const items = [1, 2, 3, 4, 5].map((id) => ({ id }));
  const ids = (list: { id: number }[]) => list.map(({ id }) => id);

  it('moves one test case before the anchor', () => {
    expect(ids(moveTestCases(items, [5], 1, 'before'))).toEqual([5, 1, 2, 3, 4]);
  });

  it('moves one test case after the anchor', () => {
    expect(ids(moveTestCases(items, [1], 5, 'after'))).toEqual([2, 3, 4, 5, 1]);
  });

  it('moves several test cases as one block in their current order', () => {
    expect(ids(moveTestCases(items, [4, 2], 1, 'before'))).toEqual([2, 4, 1, 3, 5]);
    expect(ids(moveTestCases(items, [1, 3], 4, 'after'))).toEqual([2, 4, 1, 3, 5]);
  });

  it('keeps the list when the anchor is one of the moved test cases', () => {
    expect(ids(moveTestCases(items, [2, 3], 3, 'after'))).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('enqueueReorderRequest', () => {
  const deferred = () => {
    let resolve: () => void = () => {};
    let reject: () => void = () => {};
    const promise = new Promise<void>((res, rej) => {
      resolve = res;
      reject = () => rej(new Error('failed'));
    });

    return { promise, resolve, reject };
  };

  it('sends the requests of one folder one after another, in the order of the drops', async () => {
    const calls: string[] = [];
    const first = deferred();
    const onFailed = jest.fn();

    const firstDone = enqueueReorderRequest(
      'project/1',
      () => {
        calls.push('first');

        return first.promise;
      },
      onFailed,
    );
    const secondDone = enqueueReorderRequest(
      'project/1',
      () => {
        calls.push('second');

        return Promise.resolve();
      },
      onFailed,
    );

    await Promise.resolve();
    expect(calls).toEqual(['first']);

    first.resolve();
    await Promise.all([firstDone, secondDone]);

    expect(calls).toEqual(['first', 'second']);
    expect(onFailed).not.toHaveBeenCalled();
  });

  it('reports a failure once, after the last request of the folder has settled', async () => {
    const first = deferred();
    const firstFailed = jest.fn();
    const lastFailed = jest.fn();

    const firstDone = enqueueReorderRequest('project/2', () => first.promise, firstFailed);
    const lastDone = enqueueReorderRequest('project/2', () => Promise.resolve(), lastFailed);

    first.reject();
    await Promise.all([firstDone, lastDone]);

    expect(firstFailed).not.toHaveBeenCalled();
    expect(lastFailed).toHaveBeenCalledTimes(1);
  });

  it('does not hold the requests of another folder', async () => {
    const pending = deferred();
    const request = jest.fn(() => Promise.resolve());

    void enqueueReorderRequest('project/3', () => pending.promise, jest.fn());
    await enqueueReorderRequest('project/4', request, jest.fn());

    expect(request).toHaveBeenCalledTimes(1);
    pending.resolve();
  });
});

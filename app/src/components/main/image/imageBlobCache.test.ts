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

import { clearImageCaches, createImageCache } from './imageBlobCache';

const MAX_ITEMS = 3;
const MAX_BYTES = 100;
const TTL = 1000;
const LIMITS = { maxItems: MAX_ITEMS, maxBytes: MAX_BYTES };

const blob = (size = 1): Blob => new Blob([new Uint8Array(size)]);

beforeEach(() => {
  let urlsCount = 0;
  URL.createObjectURL = jest.fn(() => {
    urlsCount += 1;
    return `blob:image-${urlsCount}`;
  });
  URL.revokeObjectURL = jest.fn();
});

describe('createImageCache', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns the same object URL of a key every time', () => {
    const cache = createImageCache(LIMITS);
    const url = cache.set('a', blob());

    expect(url).toBe('blob:image-1');
    expect(cache.get('a')).toBe(url);
    expect(cache.get('a')).toBe(url);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(cache.get('b')).toBeUndefined();
  });

  it('drops and revokes the least recently used image above the maximal count', () => {
    const cache = createImageCache(LIMITS);
    const [, urlB] = ['a', 'b', 'c'].map((key) => cache.set(key, blob()));
    cache.get('a');

    cache.set('new', blob());

    expect(cache.get('a')).toBeDefined();
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('new')).toBeDefined();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(urlB);
  });

  it('drops the least recently used images above the maximal size', () => {
    const cache = createImageCache(LIMITS);
    cache.set('a', blob(MAX_BYTES / 2));
    cache.set('b', blob(MAX_BYTES / 2));

    cache.set('c', blob(1));

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBeDefined();
    expect(cache.get('c')).toBeDefined();
  });

  it('does not keep an image larger than the whole cache', () => {
    const cache = createImageCache(LIMITS);

    expect(cache.set('huge', blob(MAX_BYTES + 1))).toBeUndefined();
    expect(cache.get('huge')).toBeUndefined();
  });

  it('replaces the image of a key and revokes the previous URL', () => {
    const cache = createImageCache(LIMITS);
    const previousUrl = cache.set('a', blob(MAX_BYTES / 2));
    const url = cache.set('a', blob());
    cache.set('b', blob(MAX_BYTES / 2));

    expect(cache.get('a')).toBe(url);
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(previousUrl);
  });

  it('drops and revokes an image once its ttl is over', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(0);
    const cache = createImageCache({ ...LIMITS, ttl: TTL });
    const url = cache.set('a', blob());

    now.mockReturnValue(TTL - 1);
    expect(cache.get('a')).toBeDefined();

    now.mockReturnValue(TTL);
    expect(cache.get('a')).toBeUndefined();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(url);
  });

  it('remembers a missing image only when it is asked to', () => {
    const cache = createImageCache({ ...LIMITS, cacheNotFound: true });
    const cacheOfFoundImages = createImageCache(LIMITS);

    cache.set('a', null);
    cacheOfFoundImages.set('a', null);

    expect(cache.get('a')).toBeNull();
    expect(cacheOfFoundImages.get('a')).toBeUndefined();
  });

  it('counts missing images in the maximal count', () => {
    const cache = createImageCache({ ...LIMITS, cacheNotFound: true });
    ['a', 'b', 'c', 'd'].forEach((key) => cache.set(key, null));

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('d')).toBeNull();
  });

  it('keeps the images of different caches apart', () => {
    const first = createImageCache(LIMITS);
    const second = createImageCache(LIMITS);
    first.set('a', blob());

    expect(second.get('a')).toBeUndefined();

    second.clear();
    expect(first.get('a')).toBeDefined();
  });
});

describe('clearImageCaches', () => {
  it('clears every created cache and revokes its URLs', () => {
    const first = createImageCache(LIMITS);
    const second = createImageCache(LIMITS);
    const firstUrl = first.set('a', blob());
    const secondUrl = second.set('b', blob());

    clearImageCaches();

    expect(first.get('a')).toBeUndefined();
    expect(second.get('b')).toBeUndefined();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(firstUrl);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(secondUrl);
  });
});

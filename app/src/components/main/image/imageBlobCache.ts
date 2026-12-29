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

// an object URL, null means that the image does not exist (404)
export type CachedImage = string | null;

export interface ImageCache {
  get: (key: string) => CachedImage | undefined;
  // returns undefined when the image is not cached
  set: (key: string, image: Blob | null) => CachedImage | undefined;
  clear: () => void;
}

interface ImageCacheOptions {
  maxItems: number;
  maxBytes: number;
  // in milliseconds, images do not expire without it
  ttl?: number;
  cacheNotFound?: boolean;
}

interface CacheEntry {
  url: CachedImage;
  size: number;
  expiresAt: number;
}

export const normalizeFileTypeForSvg = (file: Blob): Blob =>
  file.type.includes('text/xml') ? new Blob([file], { type: 'image/svg+xml' }) : file;

const imageCaches = new Set<ImageCache>();

// Images that are mounted again and again (rows of long lists) are kept as object URLs shared by all
// the rows, so that they are not requested again. The cache creates the URLs and revokes them itself.
// The least recently used ones are dropped first.
// Create caches at the module level only: they stay registered for clearImageCaches() forever.
export const createImageCache = ({
  maxItems,
  maxBytes,
  ttl = Infinity,
  cacheNotFound = false,
}: ImageCacheOptions): ImageCache => {
  const entries = new Map<string, CacheEntry>();
  let cachedBytes = 0;

  const remove = (key: string): void => {
    const entry = entries.get(key);
    if (!entry) {
      return;
    }
    if (entry.url) {
      URL.revokeObjectURL(entry.url);
    }
    cachedBytes -= entry.size;
    entries.delete(key);
  };

  const get = (key: string): CachedImage | undefined => {
    const entry = entries.get(key);
    if (!entry) {
      return undefined;
    }
    if (Date.now() >= entry.expiresAt) {
      remove(key);
      return undefined;
    }
    // move to the end as the most recently used
    entries.delete(key);
    entries.set(key, entry);
    return entry.url;
  };

  const set = (key: string, image: Blob | null): CachedImage | undefined => {
    if (image === null && !cacheNotFound) {
      return undefined;
    }
    remove(key);
    const size = image?.size ?? 0;
    if (size > maxBytes) {
      return undefined;
    }
    const url = image && URL.createObjectURL(normalizeFileTypeForSvg(image));
    entries.set(key, { url, size, expiresAt: Date.now() + ttl });
    cachedBytes += size;

    while (entries.size > maxItems || cachedBytes > maxBytes) {
      remove(entries.keys().next().value as string);
    }

    return url;
  };

  const clear = (): void => {
    entries.forEach((_, key) => remove(key));
  };

  const cache: ImageCache = { get, set, clear };
  imageCaches.add(cache);

  return cache;
};

export const clearImageCaches = (): void => {
  imageCaches.forEach((cache) => cache.clear());
};

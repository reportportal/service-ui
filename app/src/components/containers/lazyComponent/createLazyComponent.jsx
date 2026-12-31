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

import { useCallback, useEffect, useState } from 'react';
import { SpinningPreloader } from 'components/preloaders/spinningPreloader';
import { LazyComponentError } from './lazyComponentError';

/**
 * A component whose code is loaded on the first render. React.lazy remembers a failed load until
 * the page is reloaded, here the user can try again. Errors of the loaded component itself are not
 * caught.
 *
 * @param load returns a promise of the component, e.g.
 *   () => import('./component').then(({ Component }) => Component)
 * @param Fallback shown while the code is loading, gets the props of the component
 * @param ErrorFallback shown when the code is not loaded, gets the props and `retry`
 */
export const createLazyComponent = (
  load,
  { Fallback = SpinningPreloader, ErrorFallback = LazyComponentError } = {},
) => {
  // kept for the next mounts, they render at once
  let LoadedComponent = null;

  const LazyComponent = (props) => {
    const [, setIsLoaded] = useState(!!LoadedComponent);
    const [isFailed, setIsFailed] = useState(false);

    useEffect(() => {
      if (LoadedComponent || isFailed) {
        return undefined;
      }

      let isMounted = true;
      load().then(
        (component) => {
          LoadedComponent = component;
          isMounted && setIsLoaded(true);
        },
        () => {
          isMounted && setIsFailed(true);
        },
      );

      return () => {
        isMounted = false;
      };
    }, [isFailed]);

    const retry = useCallback(() => setIsFailed(false), []);

    if (LoadedComponent) {
      return <LoadedComponent {...props} />;
    }

    return isFailed ? <ErrorFallback {...props} retry={retry} /> : <Fallback {...props} />;
  };

  return LazyComponent;
};

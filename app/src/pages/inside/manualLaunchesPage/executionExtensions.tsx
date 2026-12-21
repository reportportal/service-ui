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

import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Button } from '@reportportal/ui-kit';
import type { ExecutionStatus } from 'types/testCase';

export interface Target {
  id: number;
  testCaseName: string;
  executionStatus: ExecutionStatus;
}
export interface ExecutionExtension {
  action?: {
    label: string;
    icon: ReactElement;
    open: (target: Target, trigger?: Element | null) => void;
  };
  details?: (target: Target, placement: 'page' | 'panel' | 'embedded') => ReactNode;
  status?: (target: Target) => { icon: ReactNode; label: string } | undefined;
}
export const ExtensionsContext = createContext<Record<string, ExecutionExtension>>({});
export const RefreshContext = createContext<Set<() => void> | null>(null);
export function useExecutionRefresh(refresh: () => void, executionId?: number | null) {
  const listeners = useContext(RefreshContext);
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  }, [refresh]);
  useEffect(() => {
    if (!listeners || executionId === null) return undefined;
    const notify = () => latest.current();
    listeners.add(notify);
    return () => {
      listeners.delete(notify);
    };
  }, [listeners, executionId]);
}
export function useExecutionExtensions() {
  const extensions = useContext(ExtensionsContext);
  const actions = Object.entries(extensions).flatMap(([key, { action }]) =>
    action ? [{ key, ...action }] : [],
  );
  const status = (target: Target) => {
    for (const extension of Object.values(extensions)) {
      const result = extension.status?.(target);
      if (result) return result;
    }
    return undefined;
  };
  return { actions, status };
}
export function ExecutionActions({ execution }: { execution: Target }) {
  const { actions } = useExecutionExtensions();
  return (
    <>
      {actions.map(({ key, label, icon, open }) => (
        <Button key={key} variant="ghost" icon={icon} onClick={() => open(execution)}>
          {label}
        </Button>
      ))}
    </>
  );
}
export function ExecutionDetailsAddons({
  execution,
  placement,
}: {
  execution: Target;
  placement: 'page' | 'panel' | 'embedded';
}) {
  const extensions = useContext(ExtensionsContext);
  return (
    <>
      {Object.entries(extensions).map(([key, extension]) => (
        <Fragment key={key}>{extension.details?.(execution, placement)}</Fragment>
      ))}
    </>
  );
}

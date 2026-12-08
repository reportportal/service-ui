/*
 * Copyright 2019 EPAM Systems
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

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import isEqual from 'fast-deep-equal';
import { useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import { activeDashboardIdSelector } from 'controllers/pages';
import { fetch, debounce, createClassnames } from 'common/utils';
import { ERROR_CANCELED } from 'common/utils/fetch';
import { URLS } from 'common/urls';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { LinkComponent } from 'pages/inside/common/LinkComponent';
import { normalizeSeparateInterrupted } from 'components/main/analytics/events/common/widgetPages/utils';
import { WIDGETS_STATIC_PREVIEWS } from '../widgets';
import { WidgetPreview } from '../widgetPreview';
import styles from './widgetInfoBlock.scss';
import { FieldLabel } from '@reportportal/ui-kit';
import { Widget, ContentParameters, Filter } from '../../widgetWizardModal/types';

const cx = createClassnames(styles);

interface WidgetSettings {
  filterIds?: string[];
  filters?: Filter[];
  contentParameters?: ContentParameters;
}

interface ActiveWidget extends Widget {
  description?: string;
  documentationLink?: string;
  documentationClickEventInfo?: (id: string | number, dashboardId: string) => object;
  preview?: React.ReactNode;
  criteriaRequired?: boolean;
}

interface WidgetInfoBlockProps {
  projectKey: string;
  widgetSettings?: WidgetSettings;
  activeWidget?: ActiveWidget;
  customCondition?: boolean;
}

export const WidgetInfoBlock = ({
  projectKey,
  widgetSettings = {},
  activeWidget = null,
  customCondition = true,
}: WidgetInfoBlockProps) => {
  const { formatMessage } = useIntl();
  const dashboardId = useSelector(activeDashboardIdSelector) as string;

  const [loading, setLoading] = useState(false);
  const [widgetData, setWidgetData] = useState<object | null>(null);

  const cancelDebounceRef = useRef<(() => void) | null>(null);
  const cancelRequestRef = useRef<(() => void) | null>(null);

  const cancelPending = useCallback(() => {
    cancelDebounceRef.current?.();
    cancelRequestRef.current?.();
    cancelDebounceRef.current = null;
    cancelRequestRef.current = null;
  }, []);

  const fetchWidget = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs
      debounce((ws: WidgetSettings) => {
        cancelRequestRef.current?.();
        setLoading(true);
        setWidgetData(null);
        fetch(URLS.widgetPreview(projectKey), {
          method: 'post',
          data: ws,
          abort: (cancel: () => void) => {
            cancelRequestRef.current = cancel;
          },
        })
          .then((widget: object) => {
            cancelRequestRef.current = null;
            setLoading(false);
            setWidgetData({ content: widget, ...ws });
          })
          .catch((error: { message?: string }) => {
            if (error?.message === ERROR_CANCELED) {
              return;
            }
            cancelRequestRef.current = null;
            setLoading(false);
            setWidgetData(null);
          });
      }, 300),
    [projectKey],
  );

  useEffect(() => cancelPending, [cancelPending]);

  const isMountedRef = useRef(false);
  const prevRef = useRef<{ activeWidgetId: string | number | undefined; widgetSettings: WidgetSettings }>({
    activeWidgetId: activeWidget?.id,
    widgetSettings,
  });

  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      prevRef.current = { activeWidgetId: activeWidget?.id, widgetSettings };
      return;
    }

    const prev = prevRef.current;
    prevRef.current = { activeWidgetId: activeWidget?.id, widgetSettings };

    const { filterIds = [], filters, contentParameters = {} } = widgetSettings;

    if (prev.activeWidgetId !== activeWidget?.id) {
      cancelPending();
      setLoading(false);
      setWidgetData(null);
      return;
    }

    const prevSettings = prev.widgetSettings;
    const prevSeparateInterrupted = normalizeSeparateInterrupted(
      prevSettings?.contentParameters?.widgetOptions?.separateInterrupted,
    );
    const nextSeparateInterrupted = normalizeSeparateInterrupted(
      contentParameters?.widgetOptions?.separateInterrupted,
    );
    const isPanelView = contentParameters?.widgetOptions?.viewMode === 'panel';
    if (isPanelView && prevSeparateInterrupted !== nextSeparateInterrupted) {
      setWidgetData(null);
      setLoading(true);
    }

    const prevData = {
      filterIds: prevSettings?.filterIds,
      filters: prevSettings?.filters,
      contentParameters: prevSettings?.contentParameters,
    };
    const newData = { filterIds, filters, contentParameters };

    if (customCondition && !isEqual(prevData, newData)) {
      const hasPreviewSource =
        filterIds.length || contentParameters?.widgetOptions?.launchNameFilter;

      if (!hasPreviewSource) {
        cancelPending();
        setLoading(false);
        setWidgetData(null);
      } else if (!WIDGETS_STATIC_PREVIEWS[activeWidget?.id ?? '']) {
        cancelDebounceRef.current = fetchWidget(widgetSettings);
      }
    }
  }, [activeWidget?.id, widgetSettings, customCondition, fetchWidget, cancelPending]);

  return (
    activeWidget?.id && (
      <div className={cx('edit-widget-info-section')}>
        <div className={cx('widget-info-block')}>
          <FieldLabel className={cx('widget-title')}>{activeWidget?.title}</FieldLabel>
          <div className={cx('widget-description')}>{activeWidget?.description}</div>
          {activeWidget?.documentationLink && (
            <LinkComponent
              to={activeWidget?.documentationLink}
              event={activeWidget?.documentationClickEventInfo?.(activeWidget?.id, dashboardId)}
            >
              {formatMessage(COMMON_LOCALE_KEYS.learnMore)}
            </LinkComponent>
          )}
        </div>
        <WidgetPreview
          defaultPreview={activeWidget?.preview}
          loading={loading}
          widgetType={activeWidget?.id}
          criteriaRequired={activeWidget?.criteriaRequired}
          data={widgetData}
        />
      </div>
    )
  );
};

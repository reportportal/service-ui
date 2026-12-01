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

import { getItemColor, getItemNameConfig } from 'components/widgets/common/utils';
import { DEFECTS, EXECUTIONS, TOTAL_KEY } from 'components/widgets/common/constants';
import {
  COLOR_CHART_PASSED,
  COLOR_CHART_FAILED,
  COLOR_CHART_SKIPPED,
  COLOR_CHART_TOTAL,
  COLOR_PRODUCT_BUG,
  COLOR_AUTOMATION_BUG,
  COLOR_NO_DEFECT,
  COLOR_SYSTEM_ISSUE,
  COLOR_TO_INVESTIGATE,
} from 'common/constants/colors';

const STATUS_COLORS = {
  passed: COLOR_CHART_PASSED,
  failed: COLOR_CHART_FAILED,
  skipped: COLOR_CHART_SKIPPED,
  total: COLOR_CHART_TOTAL,
};

const DEFECT_GROUP_COLORS = {
  product_bug: COLOR_PRODUCT_BUG,
  automation_bug: COLOR_AUTOMATION_BUG,
  no_defect: COLOR_NO_DEFECT,
  system_issue: COLOR_SYSTEM_ISSUE,
  to_investigate: COLOR_TO_INVESTIGATE,
};

// DS 6 chart colors: statuses and group-level defects use the Chart tokens,
// custom defect subtypes keep the color configured in the project.
export const getChartColor = (itemName, defectTypes) => {
  const { itemType, defectType, locator } = getItemNameConfig(itemName);

  if (itemType === EXECUTIONS && STATUS_COLORS[defectType]) {
    return STATUS_COLORS[defectType];
  }
  if (itemType === DEFECTS && DEFECT_GROUP_COLORS[defectType]) {
    const groupConfig = defectTypes?.[defectType.toUpperCase()];
    // a subtype keeps the color configured in the project; a subtype the project does not have
    // (removed, or listed in a widget created through the API) is drawn in its group color
    const isKnownSubtype = groupConfig?.some((item) => item.locator === locator) ?? false;
    const isGroupLevel =
      !isKnownSubtype || !locator || locator === TOTAL_KEY || locator === groupConfig[0]?.locator;
    if (isGroupLevel) {
      return DEFECT_GROUP_COLORS[defectType];
    }
  }
  return getItemColor(itemName, defectTypes);
};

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

import { COLOR_ALMOST_BLACK, COLOR_TEXT_SECONDARY } from 'common/constants/colors';

const FONT_FAMILY = 'Roboto';
const FONT_WEIGHT = 400;

export interface CenterLabelGraphicOptions {
  /** Main value shown at the center (e.g. a donut's total). */
  value: string | number;
  /** Optional smaller line below the value (e.g. "Sum", "Issues"). */
  subtitle?: string | null;
  /** Shrinks both lines for small chart containers / preview. */
  small?: boolean;
  /** Vertical center (0-100, as a % of the chart area) — match the pie/donut's own `center`. */
  centerY?: number;
  /** Extra shift down in px, for a donut that takes only a part of the chart height. */
  offsetY?: number;
  /** Distance in px between the value and the subtitle lines. */
  gap?: number;
  /** Overrides the `small`-derived font size for the value line. */
  valueFontSize?: number;
  /** Overrides the font size for the subtitle line. */
  subtitleFontSize?: number;
  /** Line box height in px of the value. Design default: 28. */
  valueLineHeight?: number;
  /** Line box height in px of the subtitle. Design default: 18. */
  subtitleLineHeight?: number;
}

interface CenterLabelGraphic {
  type: 'rect';
  silent: boolean;
  z: number;
  left: 'center';
  top: string;
  shape: { width: number; height: number };
  style: { fill: string; stroke: string };
  textContent: { style: Record<string, string | number> };
  textConfig: { position: 'inside'; offset: [number, number] };
}

/**
 * Builds an ECharts `graphic` array that renders a value (and optional subtitle)
 * centered over a donut chart. Declarative option state — updates with `setOption`.
 *
 * Used by Launch execution / Overall statistics Donut view.
 */
export const buildCenterLabelGraphic = ({
  value,
  subtitle,
  small = false,
  centerY = 50,
  offsetY = 0,
  gap = 4,
  valueFontSize = small ? 15 : 24,
  subtitleFontSize = 13,
  valueLineHeight = small ? 24 : 28,
  subtitleLineHeight = 18,
}: CenterLabelGraphicOptions): CenterLabelGraphic[] => {
  // Each line's center sits half of (the other line's box + gap) away from the donut center,
  // so the whole block is centered and the gap between the two line boxes is exactly `gap` px.
  const valueOffset = offsetY + (subtitle ? -(subtitleLineHeight + gap) / 2 : 0);
  const subtitleOffset = offsetY + (valueLineHeight + gap) / 2;

  const graphics: CenterLabelGraphic[] = [
    {
      type: 'rect',
      silent: true,
      z: 10,
      left: 'center',
      top: `${centerY}%`,
      shape: { width: 0, height: 0 },
      style: { fill: 'none', stroke: 'none' },
      textContent: {
        style: {
          text: String(value),
          fontFamily: FONT_FAMILY,
          fontSize: valueFontSize,
          fontWeight: FONT_WEIGHT,
          fill: COLOR_ALMOST_BLACK,
          stroke: 'none',
          align: 'center',
          verticalAlign: 'middle',
        },
      },
      textConfig: { position: 'inside', offset: [0, valueOffset] },
    },
  ];

  if (subtitle) {
    graphics.push({
      type: 'rect',
      silent: true,
      z: 10,
      left: 'center',
      top: `${centerY}%`,
      shape: { width: 0, height: 0 },
      style: { fill: 'none', stroke: 'none' },
      textContent: {
        style: {
          text: subtitle,
          fontFamily: FONT_FAMILY,
          fontSize: subtitleFontSize,
          fontWeight: FONT_WEIGHT,
          fill: COLOR_TEXT_SECONDARY,
          stroke: 'none',
          align: 'center',
          verticalAlign: 'middle',
        },
      },
      textConfig: { position: 'inside', offset: [0, subtitleOffset] },
    });
  }

  return graphics;
};

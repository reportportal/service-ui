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

import { buildCenterLabelGraphic } from './centerLabelGraphic';

describe('buildCenterLabelGraphic', () => {
  test('renders just the value, centered, when there is no subtitle', () => {
    const graphics = buildCenterLabelGraphic({ value: 42 });

    expect(graphics).toHaveLength(1);
    expect(graphics[0]).toMatchObject({
      type: 'rect',
      left: 'center',
      top: '50%',
      shape: { width: 0, height: 0 },
      textContent: {
        style: { text: '42', fontSize: 24, fontWeight: 400, fontFamily: 'Roboto', fill: '#3f3f3f' },
      },
      textConfig: { offset: [0, 0] },
    });
  });

  test('places the subtitle below the value, both anchored at the donut center', () => {
    const graphics = buildCenterLabelGraphic({ value: 10, subtitle: 'Sum' });

    expect(graphics).toHaveLength(2);
    expect(graphics[0].top).toBe('50%');
    expect(graphics[1].top).toBe('50%');
    expect(graphics[0].textContent.style).toMatchObject({ text: '10', fontSize: 24 });
    expect(graphics[0].textConfig.offset).toEqual([0, -11]);
    expect(graphics[1].textContent.style).toMatchObject({
      text: 'Sum',
      fontSize: 13,
      fontWeight: 400,
      fill: '#656d7a',
      fontFamily: 'Roboto',
    });
    expect(graphics[1].textConfig.offset).toEqual([0, 16]);
  });

  test('keeps the gap in px', () => {
    const [value, subtitle] = buildCenterLabelGraphic({ value: 10, subtitle: 'Sum', gap: 8 });

    expect(value.textConfig.offset).toEqual([0, -13]);
    expect(subtitle.textConfig.offset).toEqual([0, 18]);
  });

  test('shrinks the value line in small-container mode', () => {
    const graphics = buildCenterLabelGraphic({ value: 10, subtitle: 'Issues', small: true });

    expect(graphics[0].textContent.style.fontSize).toBe(15);
    expect(graphics[1].textContent.style.fontSize).toBe(13);
    expect(graphics[0].textConfig.offset).toEqual([0, -11]);
    expect(graphics[1].textConfig.offset).toEqual([0, 14]);
  });

  test('tracks a custom vertical center', () => {
    const graphics = buildCenterLabelGraphic({ value: 10, subtitle: 'Sum', centerY: 54 });

    expect(graphics[0].top).toBe('54%');
    expect(graphics[1].top).toBe('54%');
  });

  test('takes line heights from options, defaulting to the design values', () => {
    const custom = buildCenterLabelGraphic({
      value: 10,
      subtitle: 'Sum',
      valueLineHeight: 20,
      subtitleLineHeight: 14,
    });

    expect(custom[0].textConfig.offset).toEqual([0, -9]);
    expect(custom[1].textConfig.offset).toEqual([0, 12]);
  });

  test('every graphic element is silent so it never intercepts clicks/hover meant for the chart', () => {
    const graphics = buildCenterLabelGraphic({ value: 5, subtitle: 'X' });

    graphics.forEach((graphic) => {
      expect(graphic.silent).toBe(true);
    });
  });
});

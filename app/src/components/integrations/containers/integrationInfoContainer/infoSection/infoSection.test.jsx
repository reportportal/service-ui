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

import { act } from 'react';
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { InfoSection } from './infoSection';

// the logo fetches its image; what is under test here is the heading beside it
jest.mock('components/integrations/elements/pluginIcon', () => ({
  PluginIcon: () => null,
}));

const render = (props = {}) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <InfoSection title="JUnit" data={{ name: 'junit', enabled: true }} {...props} />
    </IntlProvider>,
  );

describe('InfoSection', () => {
  test('a mark beside the name sits next to the heading, not inside it', () => {
    const wrapper = render({
      afterTitle: <span data-automation-id="uploadedManuallyBadge">Uploaded Manually</span>,
    });
    const row = wrapper.find('[data-automation-id="infoSectionTitleRow"]').hostNodes();
    const heading = wrapper.find('h2');

    expect(row).toHaveLength(1);
    expect(row.hasClass('title-row')).toBe(true);
    // the heading is the plugin's name alone, for the outline and for a screen reader
    expect(heading.text()).toBe('JUnit');
    expect(heading.find('[data-automation-id="uploadedManuallyBadge"]')).toHaveLength(0);
    expect(row.childAt(0).is('h2')).toBe(true);
    expect(row.childAt(1).prop('data-automation-id')).toBe('uploadedManuallyBadge');
  });

  // the plugins page puts its meta row in place of the version line; nobody else passes one
  test('a meta row replaces the version line', () => {
    const wrapper = render({
      pluginDetails: { version: '5.7.0' },
      meta: <div data-automation-id="pluginMetaRow">Current version: 5.7.0</div>,
    });

    expect(wrapper.find('[data-automation-id="pluginMetaRow"]').hostNodes()).toHaveLength(1);
    expect(wrapper.find('span.version')).toHaveLength(0);
  });

  test('without one the version line stays as it was', () => {
    const wrapper = render({ pluginDetails: { version: '5.7.0' } });

    expect(wrapper.find('span.version').text()).toBe('version 5.7.0');
  });

  test('without a mark the heading renders as it always has, with no row around it', () => {
    const wrapper = render();
    const heading = wrapper.find('h2');

    expect(wrapper.find('[data-automation-id="infoSectionTitleRow"]')).toHaveLength(0);
    expect(heading).toHaveLength(1);
    expect(heading.hasClass('title')).toBe(true);
    expect(heading.text()).toBe('JUnit');
    expect(heading.parent().hasClass('description-block')).toBe(true);
  });

  // Installed. Premium (27706:18118) and State. Update Available (27032:9167): one right-aligned
  // group, [Manage License] [switch Enabled] [Upgrade Version], with no bordered row of its own
  describe('the header actions on the plugins page', () => {
    const actions = (props) =>
      render({
        isGlobal: true,
        asideActions: true,
        leadingAction: <button data-automation-id="leading">Manage License</button>,
        headerAction: <button data-automation-id="trailing">Upgrade Version</button>,
        ...props,
      });
    const group = (wrapper) =>
      wrapper.find('[data-automation-id="infoSectionActions"]').hostNodes();

    test('Manage License, then the switch, then Upgrade Version', () => {
      const children = group(actions()).children();

      expect(children).toHaveLength(3);
      expect(children.at(0).prop('data-automation-id')).toBe('leading');
      expect(children.at(1).find('input[type="checkbox"]')).toHaveLength(1);
      expect(children.at(2).prop('data-automation-id')).toBe('trailing');
    });

    test('the switch reads Enabled or Disabled, not On or Off', () => {
      expect(group(actions()).text()).toContain('Enabled');
      expect(
        group(actions({ data: { name: 'junit', enabled: false, groupType: 'BTS' } })).text(),
      ).toContain('Disabled');
      expect(group(actions()).text()).not.toMatch(/\bOn\b/);
    });

    test('pressing the switch asks before it changes anything', () => {
      const showToggleConfirmationModal = jest.fn();
      const wrapper = actions({ showToggleConfirmationModal });

      group(wrapper).find('input[type="checkbox"]').simulate('change');

      expect(showToggleConfirmationModal).toHaveBeenCalledTimes(1);
      expect(showToggleConfirmationModal).toHaveBeenCalledWith(
        true,
        'JUnit',
        expect.any(Function),
        undefined,
        'junit',
      );
    });

    test('the description shares its row with the actions; the name keeps the whole column', () => {
      const wrapper = actions();
      const row = wrapper.find('div.description-row');

      expect(wrapper.find('div.info-section').hasClass('with-aside-actions')).toBe(true);
      expect(row).toHaveLength(1);
      expect(row.find('p.description')).toHaveLength(1);
      expect(row.find('[data-automation-id="infoSectionActions"]').hostNodes()).toHaveLength(1);
      expect(row.find('h2')).toHaveLength(0);
    });

    test('the switch label is not squeezed into the bare 32px toggle', () => {
      expect(group(actions()).find('label').hasClass('aside-toggle')).toBe(true);
    });

    test('there is no bordered switch row', () => {
      expect(actions().find('div.switcher-block')).toHaveLength(0);
    });

    test('without it the older switch row stays as it was', () => {
      const wrapper = render({ isGlobal: true });

      expect(wrapper.find('div.switcher-block')).toHaveLength(1);
      expect(wrapper.find('span.switcher-status').text()).toBe('On');
      expect(group(wrapper)).toHaveLength(0);
      expect(wrapper.find('div.info-section').hasClass('with-aside-actions')).toBe(false);
      expect(wrapper.find('div.description-row')).toHaveLength(0);
    });
  });

  // Upgrade Version arrives after the details load and narrows the description beside it
  describe('Show more on the plugins page', () => {
    let observers;
    let textHeight;
    const originalObserver = global.ResizeObserver;
    const originalStyle = window.getComputedStyle;
    const originalScrollHeight = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      'scrollHeight',
    );

    beforeEach(() => {
      observers = [];
      textHeight = 40;
      Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
        configurable: true,
        get: () => textHeight,
      });
      global.ResizeObserver = class {
        constructor(callback) {
          this.callback = callback;
          this.disconnect = jest.fn();
          observers.push(this);
        }

        observe() {}
      };
      // the first measure, at mount, reads the height on screen
      window.getComputedStyle = () => ({ height: `${textHeight}px` });
    });

    afterEach(() => {
      global.ResizeObserver = originalObserver;
      window.getComputedStyle = originalStyle;
      if (originalScrollHeight) {
        Object.defineProperty(HTMLElement.prototype, 'scrollHeight', originalScrollHeight);
      } else {
        delete HTMLElement.prototype.scrollHeight;
      }
    });

    const resize = (wrapper, to) => {
      textHeight = to;
      act(() => observers.forEach(({ callback }) => callback()));
      wrapper.update();
    };
    const showMore = (wrapper) => wrapper.find('button.expand-button');

    test('is offered once the description outgrows three lines', () => {
      const wrapper = render({ isGlobal: true, asideActions: true });

      expect(showMore(wrapper)).toHaveLength(0);
      resize(wrapper, 80);
      expect(showMore(wrapper)).toHaveLength(1);
    });

    test('keeps the description open once the user opened it', () => {
      const wrapper = render({ isGlobal: true, asideActions: true });

      resize(wrapper, 80);
      showMore(wrapper).simulate('click');
      resize(wrapper, 100);

      expect(showMore(wrapper)).toHaveLength(0);
      expect(wrapper.find('p.description').hasClass('partially-shown')).toBe(false);
    });

    test('goes again once a wider column fits the description', () => {
      const wrapper = render({ isGlobal: true, asideActions: true });

      resize(wrapper, 80);
      resize(wrapper, 50);

      expect(showMore(wrapper)).toHaveLength(0);
      expect(wrapper.find('p.description').hasClass('partially-shown')).toBe(false);
    });

    test('a description too long at mount loses Show more when it fits', () => {
      textHeight = 80;
      const wrapper = render({ isGlobal: true, asideActions: true });

      expect(showMore(wrapper)).toHaveLength(1);
      resize(wrapper, 50);
      expect(showMore(wrapper)).toHaveLength(0);
    });

    test('stays for text the user opened, even if it would fit now', () => {
      const wrapper = render({ isGlobal: true, asideActions: true });

      resize(wrapper, 80);
      showMore(wrapper).simulate('click');
      resize(wrapper, 50);

      // nothing on screen tells the two apart, so this reads the component's own state
      expect(wrapper.find('InfoSection').instance().state).toMatchObject({
        withShowMore: true,
        expanded: true,
      });
      expect(wrapper.find('p.description').hasClass('partially-shown')).toBe(false);
    });

    test('other pages measure once, as before', () => {
      render();

      expect(observers).toHaveLength(0);
    });

    test('stops watching when the header goes', () => {
      const wrapper = render({ isGlobal: true, asideActions: true });

      wrapper.unmount();

      expect(observers[0].disconnect).toHaveBeenCalled();
    });
  });
});

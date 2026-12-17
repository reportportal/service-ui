/*
 * Copyright 2025 EPAM Systems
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

import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  testNameTitle: {
    id: 'testCaseSearch.testNameTitle',
    defaultMessage: 'Test name',
  },
  testNamePlaceholder: {
    id: 'testCaseSearch.testNamePlaceholder',
    defaultMessage: 'Enter test name',
  },
  startsWithOperator: {
    id: 'testCaseSearch.startsWithOperator',
    defaultMessage: 'starts with',
  },
  letsSearch: {
    id: 'testCaseSearch.letsSearch',
    defaultMessage: "Let's search",
  },
  provideParameters: {
    id: 'testCaseSearch.provideParameters',
    defaultMessage: 'Provide parameters to activate the test case search.',
  },
  noResultsDescription: {
    id: 'Common.noResultsDescription',
    defaultMessage:
      "Your search or filter criteria didn't match any results. Please try different keywords or adjust your filter settings.",
  },
  Attribute: {
    id: 'testCaseSearch.AttributeTitle',
    defaultMessage: 'Attribute',
  },
  oneOption: {
    id: 'testCaseSearch.oneOption',
    defaultMessage: 'Only one option, either test name or attributes, can be active at a time',
  },
  loadMore: {
    id: 'testCaseSearch.loadMore',
    defaultMessage: 'Load more',
  },
  maximumItems: {
    id: 'testCaseSearch.maximumItems',
    defaultMessage:
      'You have loaded the maximum allowed number (20) of test cases. Upgrade to the <a>Premium Feature</a> to see more.',
  },
  errorLoadingData: {
    id: 'testCaseSearch.errorLoadingData',
    defaultMessage: 'Keep typing to refine your search.',
  },
  statusTitle: {
    id: 'testCaseSearch.statusTitle',
    defaultMessage: 'Status',
  },
  statusPlaceholder: {
    id: 'testCaseSearch.statusPlaceholder',
    defaultMessage: 'Select status',
  },
  testNameOrAttributeRequired: {
    id: 'testCaseSearch.testNameOrAttributeRequired',
    defaultMessage: "Add 'Test Name' or 'Attribute' to work with 'Status' filter",
  },
  bannerTitle: {
    id: 'testCaseSearch.bannerTitle',
    defaultMessage: 'Try the updated test case search',
  },
  bannerSubtitle: {
    id: 'testCaseSearch.bannerSubtitle',
    defaultMessage: 'A structured space for exploring and filtering test cases',
  },
  documentationButton: {
    id: 'testCaseSearch.documentationButton',
    defaultMessage: 'Documentation',
  },
  openNewSearchButton: {
    id: 'testCaseSearch.openNewSearchButton',
    defaultMessage: 'Open New Search',
  },
  premiumPopupTitle: {
    id: 'testCaseSearch.premiumPopupTitle',
    defaultMessage: 'Unlock premium features',
  },
  premiumPopupSubtitle: {
    id: 'testCaseSearch.premiumPopupSubtitle',
    defaultMessage: 'Upgrade your plan to get the most out of ReportPortal and work more efficiently.',
  },
  premiumBulletQualityGates: {
    id: 'testCaseSearch.premiumBulletQualityGates',
    defaultMessage: 'Quality Gates',
  },
  premiumBulletOrganizations: {
    id: 'testCaseSearch.premiumBulletOrganizations',
    defaultMessage: 'Organizations',
  },
  premiumBulletTestExecutions: {
    id: 'testCaseSearch.premiumBulletTestExecutions',
    defaultMessage: 'Test Executions Search',
  },
  premiumBulletSSO: {
    id: 'testCaseSearch.premiumBulletSSO',
    defaultMessage: 'Single sign-on',
  },
  premiumBulletMore: {
    id: 'testCaseSearch.premiumBulletMore',
    defaultMessage: '\u2026and many more',
  },
  explorePlansButton: {
    id: 'testCaseSearch.explorePlansButton',
    defaultMessage: 'Explore Plans',
  },
  contactUsButton: {
    id: 'testCaseSearch.contactUsButton',
    defaultMessage: 'Contact us',
  },
  notNowButton: {
    id: 'testCaseSearch.notNowButton',
    defaultMessage: 'Not now',
  },
});

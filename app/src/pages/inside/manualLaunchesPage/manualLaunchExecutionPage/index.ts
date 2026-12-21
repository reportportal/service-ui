import { withExecutionExtensions } from '../executionExtensionsProvider';
import { ManualLaunchExecutionPage as Page } from './manualLaunchExecutionPage';

export const ManualLaunchExecutionPage = withExecutionExtensions(Page);

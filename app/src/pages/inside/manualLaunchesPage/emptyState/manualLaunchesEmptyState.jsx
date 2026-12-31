import { useIntl } from 'react-intl';
import PropTypes from 'prop-types';
import { Button } from '@reportportal/ui-kit';

import { useUserPermissions } from 'hooks/useUserPermissions';
import { EmptyStatePage } from 'pages/inside/common/emptyStatePage';
import { createClassnames, docsReferences } from 'common/utils';

import { messages } from '../messages';
import { messages as createManualLaunchMessages } from '../createManualLaunchModal/messages';
import { useManualLaunchesEmptyStateButtons } from './hooks/useManualLaunchesEmptyStateButtons';

import styles from './manualLaunchesEmptyState.scss';

const cx = createClassnames(styles);

export const ManualLaunchesEmptyState = ({ onCreateLaunch = null }) => {
  const { formatMessage } = useIntl();
  const { canCreateManualLaunch } = useUserPermissions();

  const buttons = useManualLaunchesEmptyStateButtons();
  const hasCreateLaunchButton = canCreateManualLaunch && Boolean(onCreateLaunch);

  return (
    <div className={cx('manual-launches-empty-state')}>
      <EmptyStatePage
        imageType="play"
        title={formatMessage(messages.noLaunches)}
        description={formatMessage(
          canCreateManualLaunch
            ? messages.noLaunchesDescription
            : messages.noLaunchesViewerDescription,
        )}
        descriptionClassName={cx({ 'description-with-main-button': hasCreateLaunchButton })}
        mainButton={
          hasCreateLaunchButton ? (
            <Button
              variant="primary"
              data-automation-id="emptyStateCreateManualLaunchButton"
              onClick={onCreateLaunch}
            >
              {formatMessage(createManualLaunchMessages.createLaunch)}
            </Button>
          ) : null
        }
        buttons={buttons}
        documentationLink={docsReferences.emptyStateManualLaunchesDocs}
      />
    </div>
  );
};

ManualLaunchesEmptyState.propTypes = {
  onCreateLaunch: PropTypes.func,
};

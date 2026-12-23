# Analytics (GA4)

## ReportPortal GA4 rules

### Submit / Apply rule

Events representing `Submit`, `Apply`, `Save`, `Create`, `Update`, `Delete`, or similar state-changing actions must be sent **only after** the application confirms successful completion of the action.

Do **not** send the success event on:

- button click
- client-side validation failure
- API/server error
- timeout
- canceled action

# EAP Lead Manager - Playwright suite

Automates the test cases that **passed** in the manual/AI QA run of
Azure DevOps **Epic 11083 - Leads management** (Test Plan 12852 / Suite 12853, Test Run 92).

| ADO Test Case | Spec | What it checks |
|---|---|---|
| 12855 | newLeads.spec.js | New Leads - View by Country groups unassigned leads by country |
| 12862 | newLeads.spec.js | Source "+N" opens Lead source details popup |
| 12865 | newLeads.spec.js | Assign without staff is blocked; Cancel makes no change |
| 12876 | newLeads.spec.js | Open list shows Managed by, timestamp and Change |
| 12867 | addLead.spec.js | Add lead - mandatory field validation |
| 12868 | addLead.spec.js | Add lead - email format validation |
| 12871 | addLead.spec.js | Referral source requires Referral name and saves |
| 12910 | addLead.spec.js | Manual routing leaves new leads unassigned |
| 12892 | leadDetail.spec.js | Activity - Email / Meeting / Call type fields |
| 12894 | leadDetail.spec.js | Activity - status changes appear in timeline |
| 12896 | leadDetail.spec.js | Follow-Up - mandatory fields and past due date |
| 12897 | leadDetail.spec.js | Follow-Up - Complete + Include completed toggle |
| 12905 | leadDetail.spec.js | Closing a lead without reason is blocked |
| 12909 | leadSettings.spec.js | Lead routing saves and persists (restores original) |
| 12912 | leadSettings.spec.js | Add closure reason (deactivated afterwards) |

## Structure (POM)

```
pages/locators/leadManager.locator.js   # dashboard + Add lead form locators
pages/locators/leadDetail.locator.js    # lead details (status, activity, follow-up)
pages/locators/leadSettings.locator.js  # routing + closure reasons
pages/leadManager.page.js               # LeadManagerPage
pages/leadDetail.page.js                # LeadDetailPage
pages/leadSettings.page.js              # LeadSettingsPage
utils/leadAppUtil.js                    # loader wait, select2, popup, validation helpers
utils/leadDataFactory.js                # unique "AIQA Auto" test data
fixtures/app.fixture.js                 # + leadManagerPage, leadDetailPage, leadSettingsPage, agentLogin
test-data/env/testv5.json               # URLs for testv5
```

## Run

```bash
npm ci
npx playwright install chromium

# password is never committed - pass it as an env variable
# PowerShell:  $env:LEAD_AGENT_PASSWORD="********"
# bash:        export LEAD_AGENT_PASSWORD='********'
npm run test:leadmanager            # headless, chromium, 1 worker
npm run test:leadmanager:headed     # watch it run
npx playwright show-report          # HTML report
```

Optional: `LEAD_AGENT_USERNAME` overrides the agent in `test-data/users.json` (`leadManagerAgent`).
Without `LEAD_AGENT_PASSWORD` the suite is **skipped** (so CI stays green).

## Notes
- testv5 is slow at times; the suite waits for the app's loading dialog (`.ui-dialog`)
  and jQuery AJAX to finish (`LeadAppUtil.waitForAppIdle`) and uses long test timeouts.
- Dropdowns are select2 widgets; `LeadAppUtil.select2()` clicks the select2 UI.
- Tests create their own data (leads / follow-ups / reasons named `AIQA Auto ...`)
  and restore shared settings (lead routing) in `finally` blocks.
- Failed manual cases are **not** automated here - they have open bugs (tag `AI_Generated_bugs`).

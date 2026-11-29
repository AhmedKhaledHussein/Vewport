# Cloud Browser — operator-only pilot

This is an optional Browserbase integration, not a public browser proxy. It remains disabled without server-only environment variables. Use a dedicated provider project with budget/concurrency limits, isolated egress denying private/metadata networks for **all** traffic (including subresources), and reviewed provider security settings. Browserbase allowedDomains alone only restricts main-frame navigation; it is not a complete egress policy. Do not set the review flag until the full provider network policy is verified. If the plan cannot enforce it, keep this integration disabled.

Configure via Vercel project settings, never commit or share secrets:
- BROWSERBASE_API_KEY
- BROWSERBASE_PROJECT_ID
- VEWPORT_CLOUD_ACCESS_CODE (random 32+ character operator secret; only enter it in Vewport pilot dialog)
- VEWPORT_CLOUD_ALLOWED_HOSTS (comma-separated exact public hosts, e.g. github.com,example.com)
- VEWPORT_CLOUD_EGRESS_REVIEWED=true (only after review above)

Set a provider-side concurrency limit and spending cap before enabling; the stateless function does not implement a global distributed rate limiter. No public user accounts or public cloud access until session quotas, authorization, abuse prevention, logging/privacy review and E2E security tests exist. Session creation is explicit, one device per click, five-minute provider timeout; signed receipts permit release; API keys and CDP URLs are not sent to clients. The live-view URL is a temporary sensitive capability. No localhost, private networks, raw IPs, custom ports, or non-HTTPS targets. DNS screening is conservative IPv4-only and does not replace provider egress restrictions or defend against all DNS changes.

Requires provider support for keep-alive, allowedDomains, live view and the selected timeout; these have not been tested with a configured account. Cloud preview is Chromium only and does not yet support Vewport synchronization, inspector or device-specific UA/DPR. Public launch is not authorized by enabling this pilot.

# Security policy

## Reporting a vulnerability

Please don't report security problems in public issues, pull requests or discussions. Report them privately through GitHub instead:

1. Open the **Security** tab of this repository.
2. Click **Report a vulnerability**.
3. Describe the problem, how to reproduce it, and the impact you expect.

Only the maintainers can see your report. We'll confirm that we received it, keep you posted while we investigate, and credit you in the published advisory if you'd like.

Please give us a reasonable amount of time to fix the problem before you disclose it.

## What's in scope

- **The library** in `src/` and the published build in `dist/`: input that crashes a computation, hangs it, or changes shared state for later calls (for example prototype pollution).
- **The supply chain**: a `dist/` that doesn't match the build of `src/`, the scripts in `scripts/`, and the CI workflows.

## What's out of scope

- **A wrong due date.** It matters a great deal, but it's a correctness bug, not a vulnerability. Open a normal issue with the office, the event, its date, the date you expected, and the legal source for it. As the README says, no attorney has signed off a rule version yet, and a person must check each date.
- Vulnerabilities in development dependencies that don't reach `dist/`.
- Reports from automated scanners with no demonstrated impact.

## Supported versions

We fix security problems on the `main` branch. The README asks you to pin a commit; update to the latest `main` to get fixes.

# Contributing

Thanks for helping make FlowLeap deadlines more correct and more complete.

## Ways to contribute

- **Report a wrong date.** Open an issue with the office, the event and its date, the date the library gave, the date you expected, and the legal source that decides it. A golden case we can copy into `cases/` is the best report.
- **Add a closing-day calendar** for a new year. See [Add a calendar](README.md#add-a-calendar).
- **Add or correct a rule version.** See [Add a rule version](README.md#add-a-rule-version), and open an issue first for a new rule.
- **Report a security problem.** Don't open an issue. Follow [SECURITY.md](SECURITY.md).

## The rules we keep

- A released rule version never changes. A change in the law, or in how we read it, is a new version.
- Every rule cites its legal sources with URLs.
- Expected dates in the golden cases come from the legal text, never from a run of the code. Write the case before the rule.
- The library has no runtime dependencies, and computes dates only. It never calls a model or a service.

## Development

You need Node 22 or later.

```bash
npm ci
npm run build
npm test
```

`npm test` fails when line, branch or function coverage of `src/` drops below 100 %. Commit `dist/` together with the source change: CI fails when `dist/` differs from the build of `src/`. CI runs on Node 22 and 24.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Keep each pull request to one change, and explain what it changes and why.
3. For a rule change, link the legal sources and list the golden cases you added.
4. Make sure `npm run build` and `npm test` pass, and that `dist/` is committed.

## Contributor License Agreement

Before we can merge your first pull request, you need to sign the [FlowLeap Contributor License Agreement](CLA.md). When you open a pull request, the CLA check comments with instructions. You sign by posting the comment it asks for. You only sign once for this repository.

You keep the copyright in your contribution. The CLA gives FlowLeap a licence to use, sublicense and relicense it, so that we can offer the project under other licences as well, for example in a hosted or commercial product. If you contribute on behalf of your employer, check that you're allowed to sign, or open an issue first so we can arrange a corporate agreement.

## License

This repository is under the [MIT License](LICENSE). Your contribution is published under the same license, in addition to the licence you give FlowLeap through the CLA.

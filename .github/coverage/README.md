# Authored coverage

From the repository root with Node.js 24:

```sh
npm ci --prefix .github/coverage --ignore-scripts
npm run --prefix .github/coverage report
```

Measures authored engine and game runtime without imposing a coverage threshold. The report excludes generated JavaScript, tests and tooling.

The shipped engine tests and actual UI handlers run against temporary instrumentation. A deterministic Canvas and clock fixture checks keyboard and scaled pointer controls, touch, pause, course HUD, timeouts, and victory. Positions are staged for some checks. This is not a browser rendering test or uninterrupted playthrough.

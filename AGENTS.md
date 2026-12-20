# Browser testing on macOS

When running under the Codex workspace sandbox, request elevated execution
before the first command that launches Chrome, including headless Playwright
tests and preview scripts. A sandboxed launch previously aborted with SIGABRT
and triggered a macOS crash report. If permission is unavailable, skip the
Chrome launch and report which visual checks remain unverified.

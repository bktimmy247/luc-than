# CI test execution and evidence ordering

All gameplay QA runs before artifact upload in `.github/workflows/ci.yml`.
Build has the `build` step ID. Each Node/browser QA step runs when build succeeds
and the workflow has not been cancelled. A failed independent QA step remains a
failure but no longer hides the results of subsequent QA suites.

Evidence logging and artifact upload follow every test step. Upload failures still
fail the job; no `continue-on-error` is added. The production job still depends on
successful CI. Existing test commands, upload paths, artifact names and retention
are preserved. No artifacts are deleted and no storage limits are bypassed.

Reason: on PR301 (run 38506521133) and PR302 (run 38508296178), artifact quota
failure after Battle VFX caused six later gameplay QA suites to be skipped.
The ordering change separates test execution from evidence storage availability.
It does not fix storage quota or certify skipped suites retroactively.

Validation: YAML parse plus comparison with main ebe7b85 verifies every original
test command and artifact configuration is retained, all upload steps are last,
and QA failure propagation remains enabled. The PR workflow provides real-run
evidence, including any newly exposed baseline gameplay failures.

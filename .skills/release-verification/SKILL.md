---
name: release-verification
description: Verify Brunch's final demo, reproducibility, evidence and course submission readiness.
---

# Release verification

Read AGENTS.md, docs/IMPLEMENTATION_AUDIT.md, docs/SPEC.md and docs/FINAL_DEMO.md. Inspect runtime versions and lockfiles, follow the existing package manager, run available build/lint/type/test scripts, and verify clean installation and browser walkthrough. Verify fixtures and assets are checked in, no secrets/API needed, offline readiness after install, and independent grader instructions. Exercise H1–H12; label each pass/fail/not-run with evidence. Report exact commands, runtime, commit, blockers and remaining manual checks. Validate the actual privacy/urgent/routine/debrief flow against README and slides. Prepare a 10-minute rehearsal script and reset strategy. Do not invent tests, data, audience feedback or completed contributions. Keep the final diff small; a teammate reviews before merge.

Start from the existing implementation and `.agent/PLAN.md`. Inspect actual code and regression tests before changing behavior.

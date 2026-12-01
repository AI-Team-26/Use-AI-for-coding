# TODO

## Backlog

- Feature 74 | todo-task: extract `_shared/session-sender.ts` (from PR #129 review)
  `todo-task.ts` still contains session-sender machinery and duplicate argument parsing:
  - session-sender machinery: `MessageSender`, `messageQueue`, `flushMessageQueue`, `safeSendUserMessage`,
    `safeSendMessage`, `hasValidSender` / `ownSessionReplacement` / `resetSender` (~100 lines)
    → `_shared/session-sender.ts` (generic "survive newSession/fork" plumbing; Bugs 43/44/48/50 fix it).
  - `parseCommandArgs` (`todo-task.ts`) and `parseReviewArgs` (`pr-review.ts`) are the same ~25 lines.
  - prompt-entry renderer: `PROMPT_ENTRY_TYPE`, `PromptEntryData`, the `registerEntryRenderer` callback and the
    `appendEntry` print path are duplicated in `todo-task.ts` and `pr-review.ts` (only the type string and title differ)
    → a small `_shared/prompt-entry.ts` taking the entry type and title as parameters.
  Keep this a mechanical PR with zero behaviour change.
  Keep the modules under `_shared/` (deployed by `containers_setup.sh`), never in the extensions root where Pi loads them.
  - Extract the remaining PR workflow (`resolveOpenPr`, `switchToPrBranch`, and `PrView`); consider a PR-specific utility module.
  - Remove the forward reference from the poller to `viewPr` if Feature 75 has not already done so.

- Feature 78 | Pi Agent: `/feature` fails when local edits block `git checkout main`.
  `pullLatestMain()` (`_shared/common.ts`) runs `git checkout main && git pull --rebase --autostash`.
  The checkout aborts when local changes would be overwritten (seen with `OpenCode/plugins/tsconfig.json`);
  `--autostash` only covers the pull, not the checkout.
  Fix: run the checkout and the pull as separate steps; the recovery dialog belongs to the checkout step
  only (a failed `pull --rebase` also leaves a dirty tree and must keep the plain notify path).
  Read the tree once with `git status --porcelain -z -uall --no-renames` (the same dirtiness check
  `switchToPrBranch()` uses). When the checkout fails and that read is not empty, ask once with
  `ctx.ui.select`. Do not match git's error text: it differs for tracked vs untracked files and is
  translated in non-English locales. The conflicting paths come from data, not stderr: keep each
  record as an `(XY, path)` pair (strip the leading `XY ` field, keep the letters — Discard needs
  them) and intersect the paths with `git diff --name-only -z --no-renames HEAD main`, split on NUL.
  `--no-renames` keeps every record a single `XY PATH` field (rename/copy records would carry two
  paths); the old path still appears as a plain delete, so the blocker stays in the intersection.
  `-z` matters: plain porcelain quotes paths with spaces (this repo has `Pi Agent/...`) while diff
  prints them raw, so a line-wise intersection misses them. `-uall` matters too: the default
  collapses a fully untracked directory into one `?? dir/` entry that never matches the file paths
  on the diff side. The `??` pairs are the untracked ones. If the intersection is empty, do not offer
  Discard (nothing to discard; the retry would fail anyway).
  Options array: `["Cancel", "Stash", "Discard"]`, or `["Cancel", "Stash"]` when no path list is passed
  (`select` has no default index, so Cancel must be first in the array):
  - Stash: `git stash push -u -m "pi auto-stash from <branch>"` (`-u` also takes untracked files,
    which plain `stash push` leaves in the way; `<branch>` = `git branch --show-current`).
    Leave the stash alone; do not pop it on another branch (that would recreate the conflict).
    Each caller prints its own success line; `/feature` says "Local changes saved in git stash.
    Run git stash pop when back on <branch>."
  - Discard: confirm first with the caller's confirm body, listing the conflicting paths
    ("Really throw away these local changes? <paths>"), then
    `git restore --source=HEAD --staged --worktree -- <paths>` for tracked ones (plain `restore` leaves
    staged changes in place and the retry fails) and `git clean -f -- <paths>` for the untracked ones,
    scoped to the same list.
  - Cancel: the caller notifies its own wording and returns false. A dismissed dialog (`undefined`, ESC)
    counts as Cancel; when `ctx.hasUI` is false or the ctx is null, take Cancel without asking.
  Ask the dialog once: if the retry still fails, report the git error (for Stash, say the work is safe in
  the stash) instead of prompting again. Other git errors keep the current notify path.
  One dirty-tree flow: extract this ask/stash/discard logic as a helper in `_shared/common.ts` and make
  `switchToPrBranch()` (`todo-task.ts`) use it too, replacing its confirm dialog. The helper only clears
  the tree and returns the outcome (`"stashed" | "discarded" | "cancelled" | "no-ui"`); it does not
  notify — each caller prints its own wording for every outcome (`/feature` on failure:
  `❌ Git update failed: <detail>`; `/pr`: "Aborted — nothing was stashed." on Cancel,
  "Commit or stash your changes first, then run /pr again." on no-UI) and does its own follow-up
  (`pullLatestMain`: retry checkout+pull; `switchToPrBranch`: the existing `gh pr checkout`).
  The helper takes the question text, the Discard confirm body, and an optional conflicting-path list
  from the caller; Discard is offered only when the list is present and non-empty, so `/pr` (which asks
  before switching, with no checkout error) keeps Stash/Cancel. `pullLatestMain` becomes async; its only
  caller (`startTask` in `todo-task.ts`) is already async.

- Feature 80 | pr-review.ts: A/B switch between single-comment and multi-comment reviews (`PR_REVIEW_MODE`)

     `/review N` only injects a prompt ("Leave a PR review comment, signed with your name"), so every agent posts
     one big comment. That breaks down on multi-point reviews:
    - you cannot see which *single* point was solved (one blob, no per-point state),
    - you cannot see whether the author processed the *whole* review,
    - replies interleave: one thread, N answers, unreadable,
    - there is no CHANGE_REQUEST / ACCEPTED state — with all agents on one account GitHub returns 422 for both
       APPROVE and REQUEST_CHANGES on a PR the same account authored,
    - the "last" review means "last comment posted", with no author and a lot of scrolling to find it.

     Add a flag next to `const DEBUG = false` (`pr-review.ts:15`), same style as `process.env.AI_AGENT_NAME` in
     `agent-name.ts:13`:
         type ReviewMode = "single" | "multi"
         const REVIEW_MODE: ReviewMode = (process.env.PR_REVIEW_MODE as ReviewMode) ?? "single"

     Today's prompt moves verbatim into `PROMPTS.single`; the arm is chosen when `/review` runs. Default `single`
     means no behaviour change when the flag is unset, so the PR can merge and the two arms are compared live.

     `PROMPTS.multi` (the A/B arm) instructs the agent to post ONE review with N inline threads:
    - `gh api repos/$OWNER/$REPO/pulls/N/reviews --input -` with a JSON heredoc (never `-f "body=..."`: a backtick or
       `$` inside a finding is replaced by the shell before `gh` sees it), `event: COMMENT` — the only review state a
       same-account reviewer may submit.
    - `body` = decision line + index, reusing the current conventions: decision first (✅ Approved / ☑️ Approved
       (can be improved) / ⛔ Rejected), numbered points with 🟥 heavy 🟧 blocking 🟨 trivial 🟦 info.
    - `comments[]` = one entry per finding (`path`, `line` on the new-file side, `side: RIGHT`); each thread body
       repeats its number (`🟧 **#2** — …`) so a reply can say "re: #2".
    - Identity and round stay in visible text: header `**🍊 Pi Orange** — review round 2`, where the round is the
       highest round the agent finds in the PR's existing reviews for that signature, plus one; and the closing
       signature `— 🍊 Pi Orange` on the review body and on every thread.
    - Findings with no diff anchor (no test added, PR-body *Files changed* table stale, Backlog entry not removed)
       cannot be inline comments: collect them and post one `gh pr comment N` summary instead. On HTTP 422 do not
       retry the same line.
    - Dedupe against existing `reviewThreads` (`isResolved`, `path`, `line`) so a re-run does not re-post findings.

     Both arms keep the recap and `[REVIEW N DONE]` so runs stay comparable, and the agent must write the arm used
     (`mode: single|multi`) in the PR's "AI agent execution report" — that is the A/B measurement: rounds to merge,
     unresolved threads at merge time, and time from review to human decision.

     Review threads stay the single source of state (Bug 73); the numbering above is for human reference only and is
     not parsed by any extension.

     Scope: `pr-review.ts` + this Backlog entry. No `todo-task.ts` changes, no PR-poller changes, no ruleset changes,
     no APPROVE/REQUEST_CHANGES, no labels in this round.
     Follow-up only if arm `multi` fails for execution reasons rather than review quality: `scripts/post_review.sh`
     taking the review JSON on stdin, to remove prompt-following from the equation.

- Feature 102 | Menu is hidden when the shall is reopened on an already running agent.
  I'm not sure how (and if) is possible to recognize this event/situation, so a workaround can be reprint the menu when there is this message: "⚠️ Invalid selection".
  This is a workaround because the user has to enter an invalid inout ("0", a number too big or a non-number).

### Pi Agent

- Feature 26 [SUSPENDED] | Pi agent: https://pi.dev/packages/pi-voice-stt tp add voice commands to Pi

- Feature 27.1 [SUSPENDED]: investigate a new pi extension to replace this built-in footer:
  ``/projects/Use-AI-for-coding (main)`` that is <folder>/<GIT branch> all printed in dark gray with this:
  ``Use-AI-for-coding`` in bright yellow removing the default prefix "/projects/"
  Also the branch is useless since it is printed in another extension.
  Investigate the built-in Pi footer (footer section) and write a document. It will be the base for the new extension.
- Feature 27.2 [SUSPENDED]: new pi extension to replace built-in footer described in Feature 27: implementation

- Feature 49 [SUSPENDED] | New Pi extension: API key rotation (pi-keyrouter alternative)
  Goal: rotate multiple API keys of the same provider automatically (e.g. several GEMINI keys under one "Google" provider), no manual model switching.
  Background: npm `pi-keyrouter` (v0.4.0) crashes on Pi 1.3.0 — it calls `ctx.modelRegistry.authStorage.setRuntimeApiKey(...)`, but @earendil-works/pi-coding-agent 1.3.0 does not expose `authStorage` (nor `setRuntimeApiKey`) to extensions at all.
  Key source (ideal): reuse the EXISTING `models.json` — no separate config file. Add support for a new optional provider-level property `additionalApiKeys`: an array of extra keys alongside the usual `apiKey`. The extension rotates over `apiKey` + all `additionalApiKeys` of the selected model's provider.
  Reference for the rotation logic idea: https://github.com/lowern1ght/pi-soly/blob/master/packages/pi-keyrouter/rotation.ts
  Build a local extension using the hooks that DO exist in 1.3.0:
  - Read the key pool from models.json (`apiKey` + `additionalApiKeys`); per-key cooldowns/maxRetries can live in the extension or as optional models.json fields
  - `before_provider_headers`: inject/override `Authorization` header from the currently selected key for `ctx.model.provider` before each provider HTTP call
  - `after_provider_response`: on status 429/401/403 mark current key bad (with cooldown) and advance to next key; verify whether Pi retries the failed request natively — if not, decide fallback (per-request round-robin vs notify user to resend)
  - Notify via ctx.ui.notify on rotation / exhaustion; runtime state only, never persisted
  Verify first: that Pi 1.3.0 tolerates the unknown `additionalApiKeys` field in models.json (ignores it without error)
  Constraints: single file under `extensions/`, reuse `_shared/common.ts` helpers where possible, well under 500 lines
 
- Bug 73 [SUSPENDED] | todo-task /pr: watch unresolved review threads

     ## Suspended 
     We want to test the GitHub App for create reviews, so a proper review will be possible from the agents.

     ## Problem
     All agents share the agent-account. GitHub does not allow approving or rejecting a PR
     opened by the same account, so agent-to-agent reviews are only plain comments.
     The PR watcher (`todo-task/pr-watcher.ts`) looks only at review verdicts
     (approved / rejected), so it never sees these comments — the PR author is not woken
     up and findings are missed. Example: PR #175 was merged with 1 of 5 review threads
     still unresolved.
     Reviews from the user-account do produce real verdicts, so the existing
     approved/rejected handling works and must stay.

     ## Proposed Solution
     Add watching of review threads next to the existing verdict checks.
     Files: `todo-task/pr-watcher.ts` and a new GraphQL helper in `_shared/github.ts`.

     - Fetch the PR with one GraphQL query per check (it replaces `gh pr view`):
       state, conflicts, verdict, head commit, plus all review threads with their
       resolved flag and comments (id, author, body, link). One subprocess call, as today.
     - Wake the agent once for each new comment in an unresolved thread. Remember the
       comment ids already reported so nothing is sent twice; if sending fails, try
       again on the next check. When a thread is resolved, stop reporting it.
     - Do not wake the agent for its own comments: recognise them by the agent's
       signature line (AI_AGENT_NAME).
     - The wake-up message lists the unresolved threads (file, line, link) and points
       to the reply endpoint described in AGENTS.md. When the last unresolved thread
       is resolved, send one "ready for merge" note.
     - Do not parse comment bodies or invent numbering to track state: GitHub's
       resolved flag is the only state.
     - Keep everything else as it is: verdict handling, conflict notices, and the
       watch end rules (merged/closed, 4-hour limit, /feature end, session shutdown).

     Order: before Feature 71 (it must not change what the watcher reads) and before
     Feature 80 (its multi-comment reviews produce the threads this task watches).
     Follow-up (separate task, needs admin token): enable
     required_review_thread_resolution in the "main branch" ruleset, so GitHub itself
     blocks merging while threads are unresolved. It is currently off.

     Done when: a new unresolved comment from another agent wakes the PR author once,
     resolving the thread stops the reports, and user-account verdicts work as today.


### OpenCode

- Bug 54 [SUSPENDED] | `opencode --continue` doesn't continue the previous session but always starts a new one — in the SAME container.
  Waiting for confirmation: if a previous session exists for the project, `--continue` should resume it; if that is what happens, there is no bug.

- Feature 66 | containers.sh: make `create_container` idempotent (Pi Agent + OpenCode)
  A re-run aborts with "name already in use" and, with `set -e`, leaves the remaining agents uncreated.
  Skip (or recreate) containers that already exist, so the step can be re-run safely.

- Feature 67 | OpenCode/containers.sh: apply the same hardening done for Pi Agent in Feature 65
  - add `#!/usr/bin/env bash` shebang (the file is executable, so `sh containers.sh` would die on `pipefail`)
  - `${1:?}` instead of `${1:-}` for the `<steps>` arg: a missing arg currently silently no-ops
  - strict step validation instead of substring matching (e.g. `create_containers` would run `create_image`)
  - resolve `constants.sh` / CWD against the script location, not the caller's CWD
  - quote `$docker_image`

- Bug 89 | The icon for activity indication always shows it in idle (hand). 
  It doesn't care about sub-agents.  
  If there are sub-agents running it should bye "running". So should be "idle" only when there is NO activity at all.
  
- Feature 999 | Test
  This is a fake feature, just to test the todo-task extension.
  Write an empty file.    
  DO NOT work on existing branch and existing PR. Ignore them and create a new branch and PR.
  Don't remove this feature from TODO in the PR.

## DONE (latest tasks completed)
- Feature 103 [feat/103_review_show_prompt]: `/review N -show` (also `-print`/`-dry`) prints the review prompt in the transcript and starts nothing; the prompt text lives in one `buildReviewPrompt()` so printed and injected prompts cannot diverge
- Feature 63 [feat/63_default_token_non_git]: `select_project` sets the agent account PAT as default GITHUB_TOKEN at menu start, so gh works in non-GIT folders too; selecting a repo still switches to its owner PAT
- Feature 101 [feat/101_show_task_prompt]: `/feature N -show` (also `-print`/`-dry`, same for `/bugfix`) prints the task prompt in the TUI without starting anything; the prompt text lives in one `buildTaskPrompt()` used by both paths
- Feature 41 [feat/41_continue_command]: new Pi extension `/continue` — sends a status-check prompt to the current session, chosen by the current Git branch (work branch vs main)
- Feature 100 [feat/100_shared_menu_helper]: `choose_from_menu` in `scripts/start_common.sh` reads the menu choice once for `select_project`, `select_org_repo` and `delete_proj` (ESC, EOF, empty line and range check in one place)
- Feature 99 [feat/99_clone_org_repo_select]: "Clone a repository" lists the `$GITHUB_ORG` repos not yet in /projects (first item: "Add it manually" = old URL input); `GITHUB_ORG` is now exported into `/scripts/.env` by both containers_setup.sh
- Feature 97 [fix/97_wipe_extensions_volume]: `containers_setup.sh` wipes and re-copies `skills` and `extensions` in each docker volume
- Bug 98 [fix/98_osc8_st_terminator]: `osc8Link()` terminates OSC 8 hyperlinks with ST (`\x1b\\`) instead of BEL, so a broken render path can no longer ring the terminal bell; output is byte-identical to pi-tui `hyperlink()`
- Feature 40 [feat/40_shared_common_helpers]: `git-info.ts`, `agent-name.ts`, `llama-server-model.ts`, `new.ts` reuse `_shared/common.ts` (colors, safeNotify, safeSetStatus); deployed copies in `~/.pi/agent/extensions` are refreshed by the user's VS Code task

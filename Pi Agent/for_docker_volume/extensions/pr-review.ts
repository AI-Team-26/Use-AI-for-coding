/**
 * /review N [note:optional] — Starts a fresh session to review a GitHub PR.
 *
 * Usage:
 *   /review 42                  — Review PR #42.
 *   /review 42 quick look       — Review PR #42 with note "quick look".
 *   /review 42 "quick look"     — Same, with quoted note (also single quote works).
 *   /review 42 -show            — Only print the review prompt in the TUI (also -print or -dry, double dash accepted); nothing is started.
 */

import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent"
import { Text } from "@earendil-works/pi-tui"
import { safeNotify as sharedSafeNotify, createDebug, type NotifyType } from "./_shared/common.ts"

const DEBUG = false
const EXTENSION = "PR-REVIEW"
let latestCtx: ExtensionContext | null = null

const debug = createDebug(EXTENSION, DEBUG)

function safeNotify(message: string, type: NotifyType = "info"): void {
    sharedSafeNotify(() => latestCtx, message, type, EXTENSION)
}

const PROMPT_ENTRY_TYPE = "pr-review-prompt" // transcript entry that shows the review prompt without sending it to the LLM
type PromptEntryData = { title: string; text: string }

const USAGE = '❌ Usage: /review <pr-number> [-show|-print|-dry] [optional note]\nExample: /review 42 or /review 42 -show "quick look"'

interface ParsedReviewArgs {
    prNumber: number
    note: string | undefined
    showOnly: boolean
    error: string | null
}

// -show / -print / -dry (single or double dash) count as a flag only when they are the
// exact first parameter after the number. An unquoted note starting with a dash is a
// usage error (quote it); a dash word later in the note is plain text.
function parseReviewArgs(args: string): ParsedReviewArgs {
    // The number must stand alone: a flag or note glued to it (e.g. "42-show") is a usage error.
    const match = args.trim().match(/^([0-9]+)(?:\s+(.*))?$/)
    if (!match) {
        return { prNumber: 0, note: undefined, showOnly: false, error: USAGE }
    }

    // Regex guarantees digits, so only the zero case can fail here.
    const prNumber = parseInt(match[1], 10)
    if (prNumber <= 0) {
        return { prNumber: 0, note: undefined, showOnly: false, error: "❌ PR number must be a positive integer." }
    }

    let notePart = (match[2] ?? "").trim()
    const flagMatch = notePart.match(/^--?(show|print|dry)(?=\s|$)\s*(.*)$/)
    const showOnly = flagMatch !== null
    if (flagMatch) notePart = (flagMatch[2] ?? "").trim()
    // A mistyped flag (e.g. "-shwo") must not silently become a note and start a real review.
    if (notePart.startsWith("-")) {
        const token = notePart.split(/\s/)[0]
        return { prNumber: 0, note: undefined, showOnly: false, error: `❌ Unknown option "${token}". The only flags are -show/-print/-dry, right after the number. For a note starting with a dash, quote it: /review 42 "-urgent look"` }
    }
    let note: string | undefined = notePart || undefined
    // Strip surrounding quotes if present
    if (note && ((note.startsWith('"') && note.endsWith('"')) || (note.startsWith("'") && note.endsWith("'")))) {
        note = note.slice(1, -1).trim()
    }

    return { prNumber, note, showOnly, error: null }
}

// Build the message injected to the agent for a PR review. Also used by the
// -show flag, so the printed prompt and the injected prompt can never diverge.
function buildReviewPrompt(prNumber: number, note: string | undefined): string {
    return `Review **PR ${prNumber}** of this repository.
- Number: ${prNumber}
- Optional user note: ${note ?? "None"}

Follow the repository's AGENTS.md instructions.
Review only. Do not modify code.
If the PR is not open, say so and stop.

## Goal

Answer two questions: is this the right design for the task, and is it
implemented correctly? The review must be proportional to the task: a small
feature gets a small review.

## 1. Pick the review depth first

- No numbered review yet: review the whole diff.
- Earlier reviews exist: review only `git diff <last reviewed commit>..HEAD`,
  plus one check that the earlier fixes did not break something. Do not
  re-review untouched code.

Read the PR description, the task in `TODO.md`, and every earlier review
before judging anything. A point an earlier review already settled is closed.
Do not raise it again in new words unless is blocking.

## 2. Judge the design

Look at responsibilities, domain states, boundaries, and whether a smaller
design already exists in the repo. Skip the axes that do not apply.

A finding must come from one of these:
- a task requirement is missing
- a concrete defect or regression
- a security or data-loss risk
- a design choice that costs a real maintainer real time now, and you can
  name the cost and the smallest fix

Everything else is a preference. Drop it.

Test helpers and fixtures are tools, not product code. Report one only when a
test is wrong or the important behaviour has no test.

## 3. Check the implementation

Requirements, correctness, security, error paths, storage or API
compatibility, and tests for the important behaviour. Run the repo checks when
practical. State what you verified and what you could not.

## 4. Filter every finding before posting

- Is it supported by the code and its callers?
- Did this PR cause it, or was it already there?
- Was it asked for by an earlier review? Then it is settled.
- Was the code written only to satisfy an earlier non-blocking finding? A new
  finding on it restarts the loop. Drop it.
- Would the owner change it if the PR were already merged? If no, drop it.

Post at most two non-blocking findings. Post every blocking one.

## 5. Stop rule

- Nothing blocking left: post ✅ Approved. Zero findings is the normal end.
- Never add a finding to justify a round.
- Do not post a numbered review that contains only 🟨 findings. If one note is
  worth keeping, put it in the recap as one optional follow-up line.
- An approved PR that only fixed the previous review's points gets one line of
  confirmation and no new findings.

## Verdicts

- ✅ Approved — no actionable findings. Stop here.
- ☑️ Approved (can be improved) — non-blocking notes only. The PR can merge as
  it is and needs no further review round. Say so in one line.
- ⛔ Rejected — at least one blocking finding.

## Post the review

Signed with your name. Number it: highest existing review number + 1.

```
<verdict> by <agent>
Review <number>
```

- Short **Design assessment** first: are responsibilities, state model and
  boundaries suitable? What is the main concern, or why is the approach fine?
  Name the limits of the assessment.
- Then the findings, numbered from 1, most important first, each with: the
  problem, the practical consequence, the smallest useful fix, and the file
  plus function or line.
- Severity: 🟥 critical (security, data loss), 🟧 blocking (missing
  requirement, regression, concrete defect), 🟨 non-blocking.
- Number all findings across the review: 1. 🟧 ... 2. 🟨 ...

- Architecture concerns are not automatically blocking. Block only with a
  concrete defect or an unmet requirement.
- Use APPROVE when nothing blocks, REQUEST_CHANGES when something does. If the
  PR author is the same GitHub account, use COMMENT with the verdict in the
  body.
- If posting fails or is not allowed, say what stopped it. Never claim a review
  was posted when it was not.
- Do not point out that the branch is behind main.
- Put the reviewed commit hash at the bottom, as secondary detail.

## Report back

Main design assessment. Blocking changes needed, yes or no. Verification
limits. Link to the review.

The very last line of your response MUST be exactly:
[REVIEW FOR ${prNumber} DONE]`
}

export default function prExtension(pi: ExtensionAPI) {
    // Show the prompt printed by -show as plain text in the transcript (never sent to the LLM).
    pi.registerEntryRenderer<PromptEntryData>(PROMPT_ENTRY_TYPE, (entry, _options, theme) => {
        if (!entry.data) return undefined
        return new Text(`${theme.fg("dim", entry.data.title)}\n${entry.data.text}`)
    })

    pi.registerCommand("review", {
        description: "Start a fresh session to review a GitHub PR. Usage: /review <pr-number> [-show|-print|-dry] [optional note]",
        handler: async (args, ctx) => {
            latestCtx = ctx
            const { prNumber, note, showOnly, error } = parseReviewArgs(args)
            if (error) return safeNotify(error, "error")

            // -show: print the prompt in the transcript and change nothing — no session
            // switch, no message to the agent.
            if (showOnly) {
                pi.appendEntry<PromptEntryData>(PROMPT_ENTRY_TYPE, {
                    title: `Prompt for /review ${prNumber} (copy it for other tools — not sent to the agent):`,
                    text: buildReviewPrompt(prNumber, note),
                })
                return
            }

            const prompt = buildReviewPrompt(prNumber, note)

            try {
                await ctx.newSession({
                    withSession: async (newCtx) => {
                        latestCtx = newCtx
                        //await newCtx.sendUserMessage(prompt)
                        await newCtx.sendMessage(
                            { customType: "pr-review-2-task", content: prompt, display: false },
                            { triggerTurn: true }, // starts the agent run immediately
                        )
                    },
                })
            } catch (err) {
                debug(`Failed to start new session. ${err}`)
                safeNotify(`❌ Failed to start fresh session for PR #${prNumber}: ${err instanceof Error ? err.message : String(err)}`, "error")
            }
        },
    })
}

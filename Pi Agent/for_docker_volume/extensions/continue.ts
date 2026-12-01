/**
 * /continue — ask the agent to verify the current work status and carry on.
 *
 * Sends a prompt to the current session, chosen by the current Git branch:
 * - not on main: check that the job is done, changes are committed, and look
 *   at the PR and its unresolved review comments.
 * - on main: check the branches, delete the ones whose PRs are merged, and
 *   recap the status of open PRs.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { execSync } from "node:child_process"

const ON_MAIN_PROMPT = "Verify branches. Do they have open PRs. If PRs are merged delete them. if there are open PRs, recap the status."
const ON_BRANCH_PROMPT =
    "Verify the branch status: is the job done and all the changes committed?\n There is a PR?\n There are unresolved review comments?"

export default function continueExtension(pi: ExtensionAPI) {
    pi.registerCommand("continue", {
        description: "Verify branch/PR status and continue the work",
        handler: async (_args, ctx) => {
            const cwd = ctx.cwd ?? process.cwd()
            let branch: string
            try {
                branch = execSync("git branch --show-current", { cwd, encoding: "utf-8", stdio: "pipe" }).trim()
            } catch (err) {
                const e = err as { stderr?: string; message: string }
                // Show git's own error (up to 3 lines): the failure is not always "not a repo",
                // e.g. "detected dubious ownership" in Docker volumes.
                const detail = ((e.stderr ?? "").trim() || e.message).split("\n").slice(0, 3).join("\n")
                ctx.ui.notify(`❌ /continue: git branch check failed: ${detail}`, "error")
                return
            }
            // An empty branch name means detached HEAD: treat it like a work branch.
            // "followUp" queues the prompt until the current turn ends: the status check
            // should run on finished work, not interrupt the agent mid-edit.
            pi.sendUserMessage(branch === "main" ? ON_MAIN_PROMPT : ON_BRANCH_PROMPT, { deliverAs: "followUp" })
        },
    })
}

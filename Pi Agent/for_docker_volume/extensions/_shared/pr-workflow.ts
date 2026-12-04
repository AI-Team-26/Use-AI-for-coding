/**
 * PR helpers shared by the extensions that read a pull request from GitHub
 * (`gh pr view`), pick the PR to work on and switch the checkout to its branch.
 *
 * Notifications and the console prefix come from the caller (PrWorkflowDeps), so the
 * messages look like those of the extension that asked for them.
 */

import type { ExtensionCommandContext } from "@earendil-works/pi-coding-agent"
import { execSync, spawnSync } from "node:child_process"
import { osc8Link, type NotifyType } from "./common.ts"
import { getOpenPrList, viewPr as githubViewPr, type PrSummary } from "./github.ts"

export interface PrWorkflowDeps {
    /** Extension name, used as the prefix of console errors. */
    extension: string
    notify(message: string, type?: NotifyType): void
}

/** `gh pr view` with the shared parse-error report, so the text and the prefix live in one place. */
export function viewPr<T>(cwd: string, ref: number | string, fields: string, deps: PrWorkflowDeps): T | null {
    return githubViewPr<T>(cwd, ref, fields, () => {
        console.error(`❌ [${deps.extension}] Failed to parse result of viewPr() call.`)
        deps.notify("❌ Failed to parse result of viewPr() call", "error")
    })
}

// Resolve which PR to watch: one open PR is picked automatically, several are offered through a dialog,
// and an explicit number/URL always targets that specific PR — even when it is no longer open, in which case the user is told its state.
export async function resolveOpenPr(ctx: ExtensionCommandContext, cwd: string, deps: PrWorkflowDeps, prNumberArg?: number): Promise<PrSummary | null> {
    const prs = getOpenPrList<PrSummary>(cwd, "number,headRefName,title")

    if (prNumberArg !== undefined) {
        const pr = prs.find((p) => p.number === prNumberArg)
        if (pr) return pr

        const other = viewPr<PrSummary & { state: string; url?: string }>(cwd, prNumberArg, "number,state,title,headRefName,url", deps)
        if (!other) {
            deps.notify(`❌ PR #${prNumberArg} was not found in this repository.`, "error")
            return null
        }
        // still open but outside the listed window
        if (other.state === "OPEN") return { number: other.number, headRefName: other.headRefName, title: other.title }
        const outcome = other.state === "MERGED" ? "already merged" : `closed (${other.state})`
        deps.notify(`ℹ️ ${osc8Link(other.url ?? "", `PR #${other.number}`)} is ${outcome} — nothing to poll.`, "warning")
        return null
    }

    if (prs.length === 0) {
        deps.notify("No open PR found on this repository.", "warning")
        return null
    }
    if (prs.length === 1) return prs[0]

    if (!ctx.hasUI) {
        deps.notify(`Multiple open PRs — run "/pr <number>" to pick one:\n${prs.map((p) => `#${p.number} ${p.headRefName}`).join("\n")}`, "warning")
        return null
    }
    const options = prs.map((p) => `#${p.number} ${p.headRefName} — ${p.title}`)
    const choice = await ctx.ui.select("Which open PR do you want to work on?", options)
    return prs[options.indexOf(choice ?? "")] ?? null
}

// Move to the branch of the PR to watch. Uncommitted changes would silently follow the
// checkout and pollute the PR branch, so report them and ask (stash-and-continue vs abort).
export async function switchToPrBranch(ctx: ExtensionCommandContext, cwd: string, pr: PrSummary, deps: PrWorkflowDeps): Promise<boolean> {
    const current = execSync("git branch --show-current", { cwd, encoding: "utf-8" }).trim()
    if (current === pr.headRefName) return true

    const status = execSync("git status --porcelain", { cwd, encoding: "utf-8" }).trim()
    if (status) {
        const files = status
            .split("\n")
            .slice(0, 10)
            .map((l) => l.trim())
            .join("\n")
        deps.notify(`⚠️ Uncommitted changes present — they would follow the branch switch:\n${files}`, "warning")
        if (!ctx.hasUI) {
            deps.notify("Commit or stash your changes first, then run /pr again.", "warning")
            return false
        }
        const stash = await ctx.ui.confirm(
            "Switch to PR branch",
            `PR #${pr.number} (${pr.headRefName}) needs a branch switch. Stash your uncommitted changes and continue? (run "git stash pop" to restore them later)`,
        )
        if (!stash) {
            deps.notify("Aborted — nothing was stashed.", "info")
            return false
        }
        const stashRes = spawnSync("git", ["stash", "push", "-u", "-m", "pi /pr auto-stash before branch switch"], { cwd, encoding: "utf-8" })
        if (stashRes.status !== 0) {
            deps.notify(`❌ git stash failed: ${stashRes.stderr}`, "error")
            return false
        }
        deps.notify('Changes stashed — run "git stash pop" when back on your branch.', "info")
    }

    const checkoutRes = spawnSync("gh", ["pr", "checkout", String(pr.number)], { cwd, encoding: "utf-8" })
    if (checkoutRes.status !== 0) {
        deps.notify(`❌ Failed to switch to PR #${pr.number}: ${checkoutRes.stderr}`, "error")
        return false
    }
    deps.notify(`Switched to branch '${pr.headRefName}' (PR #${pr.number}).`, "info")
    return true
}
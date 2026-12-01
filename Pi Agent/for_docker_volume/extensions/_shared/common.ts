// ~/.pi/agent/extensions/_shared/common.ts
/**
 * Shared helpers for Pi extensions: status bar, notifications, OSC 8 links,
 * debug logging and ANSI colors.
 *
 * Lives in `_shared/` without an `index.ts` and without a `package.json`,
 * so Pi does not discover it as an extension (only `*.ts` files directly in
 * the extensions folder and `<dir>/index.ts` are loaded).
 */

import type { ExtensionContext } from "@earendil-works/pi-coding-agent"
import { execSync, spawnSync } from "node:child_process"

// ANSI colors — passed straight into the status line (the footer does not strip escapes)
export const CYAN = "\x1b[36m"
export const BLUE = "\x1b[34m"
export const GREEN = "\x1b[32m"
export const GRAY = "\x1b[90m" // bright gray / dim white
export const DIM = "\x1b[2m" // dim (renders as darker version of current fg)
export const RESET = "\x1b[0m"

export type NotifyType = "info" | "warning" | "error"
export type ContextGetter = () => ExtensionContext | null

/**
 * Build an OSC 8 hyperlink escape sequence wrapping `text` so terminals that
 * support it (iTerm2/Kitty/WezTerm/VS Code) render it as a clickable link.
 * Degrades gracefully to plain text in unsupported terminals.
 */
export function osc8Link(url: string, text: string): string {
    if (!url) return text
    return `\x1b]8;;${url}\x1b\\${text}\x1b]8;;\x1b\\`
}

/**
 * Guarded UI notification for calls made outside a fresh handler/event scope
 * (timers, post-await code). The context is read lazily because it can be
 * replaced by a session swap while the caller is running.
 * Skips only when no ctx arrived yet; any other failure is logged, never silenced.
 */
export function safeNotify(getCtx: ContextGetter, message: string, type: NotifyType = "info", source = "EXTENSION"): void {
    const ctx = getCtx()
    if (ctx === null) {
        console.error(`${source} ❌ safeNotify() got a null ctx`)
        console.info(`${source} ${message}`)
        return
    }
    try {
        ctx.ui.notify(message, type)
    } catch (err) {
        console.error(`${source} ❌ safeNotify() failed.`, err)
    }
}

/**
 * Guarded status bar update for calls made outside a fresh handler/event scope.
 * Failures are reported through the provided `notify` so the extension prefix
 * and the delivery channel stay those of the calling extension.
 */
export function safeSetStatus(
    getCtx: ContextGetter,
    key: string,
    text: string | undefined,
    source = "EXTENSION",
): void {
    const ctx = getCtx()
    if (ctx === null) {        
        console.error(`${source} ❌ safeSetStatus() got a null ctx`)
        console.info(`${source} ${key} ${text}`)
        return
    }
    try {
        ctx.ui.setStatus(key, text)
    } catch (err) {
        console.error(`${source} ❌ safeSetStatus() failed.`, err)
        // On a stale ctx every ctx.ui access throws, notify included: guard it so
        // a failing status write can never escape into a timer and crash Pi.
        try {
            ctx.ui.notify(`${source} ❌ safeSetStatus() failed. ${err}.`, "error")
        } catch {
            // already reported on the console above
        }
    }
}

/**
 * Create a debug logger that logs only when `enabled`, tagged with the name
 * of the extension it belongs to.
 */
export function createDebug(name: string, enabled = false): (message: string) => void {
    return (message: string) => {
        if (enabled) console.debug(`\n[DEBUG][${name}] ${message}`)
    }
}

/**
 * Checkout main + pull so we read the latest TODO.md; notifies with the real error on failure.
 * Local changes can block the checkout (--autostash only covers the pull): when they do,
 * ask once whether to stash or discard them, then retry the checkout a single time.
 * Discard removes ALL local changes (tracked, staged and untracked), not only the blockers:
 * isolating the blockers would require parsing git's translated error text.
 */
export async function pullLatestMain(getCtx: ContextGetter, cwd: string): Promise<boolean> {
    const run = (command: string): string => execSync(command, { cwd, encoding: "utf-8", stdio: "pipe" })
    const fail = (err: unknown): boolean => {
        const e = err as { stderr?: string; message: string }
        const detail = (e.stderr ?? "").trim() || e.message
        safeNotify(getCtx, `❌ Git update failed: ${detail}`, "error")
        return false
    }

    try {
        run("git checkout main")
    } catch (err) {
        let dirty = false
        try {
            dirty = run("git status --porcelain").trim() !== ""
        } catch {
            // status itself failed: treat as a plain git error below
        }
        const ctx = getCtx()
        if (!dirty || ctx === null || !ctx.hasUI) return fail(err)

        const STASH = "Stash the changes and continue (restore later with git stash pop)"
        const DISCARD = "Discard the changes permanently and continue"
        const choice = await ctx.ui.select("Local changes block the switch to main. What should happen to them?", [
            STASH,
            DISCARD,
            "Cancel — stay on the current branch",
        ])
        if (choice === STASH) {
            try {
                run("git stash push -u -m 'pi auto-stash before switch to main'")
            } catch (stashErr) {
                return fail(stashErr)
            }
            safeNotify(getCtx, 'Changes stashed — run "git stash pop" when back on your branch.', "info")
        } else if (choice === DISCARD) {
            const confirmed = await ctx.ui.confirm(
                "Discard local changes",
                "This permanently deletes all local changes, including staged and untracked files. Continue?",
            )
            if (!confirmed) return fail(err)
            try {
                run("git reset --hard")
                run("git clean -fd")
            } catch (discardErr) {
                return fail(discardErr)
            }
        } else {
            // Cancel, ESC or dismissed dialog
            return fail(err)
        }
        try {
            run("git checkout main")
        } catch (retryErr) {
            return fail(retryErr)
        }
    }

    try {
        // --rebase reconciles divergent branches without a merge commit;
        // --autostash keeps uncommitted work out of the way during the pull.
        run("git pull --rebase --autostash")
    } catch (err) {
        return fail(err)
    }
    safeNotify(getCtx, `Moved to updated main branch`, "info")
    return true
}
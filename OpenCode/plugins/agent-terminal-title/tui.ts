import { Plugin } from "@opencode/plugin/tui"

const RUNNING_ICON = "⏳"
const IDLE_ICON = "🖐️"
const REFRESH_POLL_MS = 1_000

/**
 * Overwrite the TUI terminal title to show the agent name and the session status: running or idle (done).
 * The session counts as running while it or any of its sub-agent sessions is working.
 * AI_AGENT_NAME environment variable is used for the agent name.
 */
export default Plugin.define({
    id: "agent-terminal-title",
    setup(context) {
        const agentName = process.env.AI_AGENT_NAME?.trim() || "agent"
        let lastTitle: string | undefined

        const write = (running: boolean) => {
            if (context.renderer.isDestroyed) return
            const title = `${running ? RUNNING_ICON : IDLE_ICON} ${agentName}`
            if (title === lastTitle) return
            lastTitle = title
            context.renderer.setTerminalTitle(title)
        }

        const activeSessionID = () => {
            const route = context.ui.router.current()
            return route.type === "session" ? route.sessionID : undefined
        }

        const refresh = () => {
            const sessionID = activeSessionID()
            // The viewed session is listed explicitly because family() misses it until its first sync completes.
            const running =
                sessionID !== undefined && [sessionID, ...context.data.session.family(sessionID)].some((id) => context.data.session.status(id) === "running")
            write(running)
        }

        refresh()

        const stopStatus = context.data.on("session.status", refresh)
        const stopViewed = context.data.on("session.viewed", refresh)
        const stopIdle = context.data.on("session.idle", refresh)

        // Polling heals any missed event and sessions not yet registered in the client store.
        const refreshTimer = setInterval(refresh, REFRESH_POLL_MS)

        return () => {
            clearInterval(refreshTimer)
            stopStatus()
            stopViewed()
            stopIdle()
            lastTitle = undefined
            if (!context.renderer.isDestroyed) context.renderer.setTerminalTitle("")
        }
    },
})

import { Plugin } from "@opencode/plugin/tui"

const RUNNING_ICON = "⏳"
const IDLE_ICON = "🖐️"
const ROUTE_POLL_MS = 1_000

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

        const activeRoute = () => {
            const route = context.ui.router.current()
            return route.type === "session" ? { key: `session:${route.sessionID}`, sessionID: route.sessionID } : { key: route.type, sessionID: undefined }
        }

        const activeSessionID = () => activeRoute().sessionID

        const refresh = () => {
            const sessionID = activeSessionID()
            const running =
                sessionID !== undefined && [sessionID, ...context.data.session.family(sessionID)].some((id) => context.data.session.status(id) === "running")
            write(running)
        }

        refresh()

        const stopStatus = context.data.on("session.status", refresh)
        const stopViewed = context.data.on("session.viewed", refresh)
        const stopIdle = context.data.on("session.idle", refresh)
        // The client store fills session.status() from the execution events, so refresh on those too.
        const stopExecution = (["session.execution.started", "session.execution.succeeded", "session.execution.failed", "session.execution.interrupted"] as const).map(
            (type) => context.data.on(type, refresh),
        )

        let lastRouteKey = activeRoute().key
        const routePollTimer = setInterval(() => {
            const { key } = activeRoute()
            if (key === lastRouteKey) return
            lastRouteKey = key
            refresh()
        }, ROUTE_POLL_MS)

        return () => {
            clearInterval(routePollTimer)
            stopStatus()
            stopViewed()
            stopIdle()
            stopExecution.forEach((stop) => stop())
            lastTitle = undefined
            if (!context.renderer.isDestroyed) context.renderer.setTerminalTitle("")
        }
    },
})

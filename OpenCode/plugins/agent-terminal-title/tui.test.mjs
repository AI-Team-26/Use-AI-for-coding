// Behavior test for the terminal-title plugin: runs the real tui.ts against a fake host context
// and checks which icon (running / idle) it writes for main-session and sub-agent activity.
// Run with: node tui.test.mjs (Node 22.18+ or 23.6+, where TypeScript type stripping is on by
// default; the @opencode/plugin/tui import is stubbed because the real package only loads
// inside the OpenCode TUI host).
import { registerHooks } from "node:module"

const stubUrl = "data:text/javascript," + encodeURIComponent("export const Plugin = { define: (config) => config }")
registerHooks({
    resolve(specifier, context, next) {
        if (specifier === "@opencode/plugin/tui") return { url: stubUrl, shortCircuit: true }
        return next(specifier, context)
    },
})

const { default: plugin } = await import("./tui.ts")

function makeContext() {
    const handlers = new Map()
    const statuses = new Map()
    const families = new Map()
    let route = { type: "home" }
    const titles = []
    const ctx = {
        renderer: { isDestroyed: false, setTerminalTitle: (t) => titles.push(t) },
        ui: { router: { current: () => route } },
        data: {
            on: (type, handler) => {
                handlers.set(type, handler)
                return () => handlers.delete(type)
            },
            session: {
                status: (id) => statuses.get(id) ?? "idle",
                family: (id) => families.get(id) ?? [],
            },
        },
    }
    return {
        ctx,
        titles,
        emit: (type, sessionID) => handlers.get(type)?.({ data: { sessionID, status: { type: statuses.get(sessionID) ?? "idle" } } }),
        setRoute: (r) => (route = r),
        statuses,
        families,
    }
}

let failures = 0
const check = (name, actual, expected) => {
    const ok = actual === expected
    if (!ok) failures++
    console.log(`${ok ? "PASS" : "FAIL"} ${name}: got "${actual}", want "${expected}"`)
}

process.env.AI_AGENT_NAME = "Tester"

// Parent idle, sub-agent running -> running icon; transitions back to idle and running.
{
    const t = makeContext()
    t.setRoute({ type: "session", sessionID: "parent" })
    t.statuses.set("parent", "idle")
    t.statuses.set("child", "running")
    t.families.set("parent", ["parent", "child"])
    plugin.setup(t.ctx)
    check("sub-agent running shows running", t.titles.at(-1), "⏳ Tester")

    t.statuses.set("child", "idle")
    t.emit("session.idle", "child")
    check("all idle shows idle", t.titles.at(-1), "🖐️ Tester")

    t.statuses.set("parent", "running")
    t.emit("session.status", "parent")
    check("parent running shows running", t.titles.at(-1), "⏳ Tester")
}

// Subscribed events refresh the icon immediately, without waiting for the poll.
{
    const t = makeContext()
    t.setRoute({ type: "session", sessionID: "parent" })
    t.families.set("parent", ["parent", "child"])
    const teardown = plugin.setup(t.ctx)
    check("starts idle", t.titles.at(-1), "🖐️ Tester")

    t.statuses.set("child", "running")
    t.emit("session.status", "child")
    check("session.status for sub-agent shows running", t.titles.at(-1), "⏳ Tester")

    t.statuses.set("child", "idle")
    t.emit("session.idle", "child")
    check("session.idle for sub-agent shows idle", t.titles.at(-1), "🖐️ Tester")
    teardown()
}

// Unrelated session events do not change the icon.
{
    const t = makeContext()
    t.setRoute({ type: "session", sessionID: "parent" })
    t.families.set("parent", ["parent"])
    t.statuses.set("other", "running")
    plugin.setup(t.ctx)
    t.emit("session.status", "other")
    t.emit("session.idle", "other")
    check("unrelated session keeps idle", t.titles.at(-1), "🖐️ Tester")
}

// Family not registered in the client store yet: the viewed session itself still counts.
{
    const t = makeContext()
    t.setRoute({ type: "session", sessionID: "parent" })
    t.statuses.set("parent", "running")
    plugin.setup(t.ctx)
    check("unregistered family, running parent", t.titles.at(-1), "⏳ Tester")
}

// Home route -> idle.
{
    const t = makeContext()
    plugin.setup(t.ctx)
    check("home route idle", t.titles.at(-1), "🖐️ Tester")
}

// The 1-second poll refreshes the icon even when no event arrives.
{
    const t = makeContext()
    t.setRoute({ type: "session", sessionID: "parent" })
    t.families.set("parent", ["parent", "child"])
    const teardown = plugin.setup(t.ctx)
    check("poll starts idle", t.titles.at(-1), "🖐️ Tester")
    t.statuses.set("child", "running")
    await new Promise((resolve) => setTimeout(resolve, 1_100))
    check("poll picks up sub-agent without event", t.titles.at(-1), "⏳ Tester")
    teardown()
}

process.exit(failures ? 1 : 0)

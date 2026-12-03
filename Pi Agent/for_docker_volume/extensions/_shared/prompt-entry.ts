/**
 * Transcript entry that shows a command prompt (for example the `/feature N -show`
 * output) without sending it to the agent.
 *
 * The entry type is owned by the calling extension; this module only renders and
 * appends it, so every extension prints the prompt the same way.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { Text } from "@earendil-works/pi-tui"

export interface PromptEntryData {
    title: string
    text: string
}

/** Handle for one registered entry type: it can only print entries of that type. */
export interface PromptEntry {
    /** Print a prompt in the transcript without sending it to the agent. */
    show(title: string, text: string): void
}

/**
 * Register the renderer for the prompt entries of `entryType` (dim title, prompt below)
 * and return the handle used to print them.
 */
export function registerPromptEntry(pi: ExtensionAPI, entryType: string): PromptEntry {
    pi.registerEntryRenderer<PromptEntryData>(entryType, (entry, _options, theme) => {
        if (!entry.data) return undefined
        return new Text(`${theme.fg("dim", entry.data.title)}\n${entry.data.text}`)
    })
    return { show: (title, text) => pi.appendEntry<PromptEntryData>(entryType, { title, text }) }
}
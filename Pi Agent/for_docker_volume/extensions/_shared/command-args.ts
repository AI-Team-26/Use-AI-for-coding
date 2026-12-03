/**
 * Argument parser shared by the commands that take a number plus an optional note
 * (`/feature`, `/bugfix`, `/review`).
 *
 * Each command passes its own rules, because they differ in the number format, in the
 * word that ends the activity, and in the error texts.
 */

export interface ParsedArgs {
    /** Task or PR number; -1 when the arguments are invalid (callers must check `error` first); 0 means the end word. */
    number: number
    note: string | undefined
    /** True when -show, -print or -dry was given: print the prompt and start nothing. */
    showOnly: boolean
    /** Error text to show the user; when set, the other fields must not be used. */
    error: string | null
}

export interface ArgParseRules {
    /** `integer` accepts `/review 42`, `float` also accepts `/feature 7.2`. */
    number: "integer" | "float"
    /** Word that ends the current activity instead of naming one; parsed as number 0. */
    endWord?: string
    /** Error text for a missing or malformed number. */
    usageError: string
    /** Error text for number 0; falls back to `usageError` when the command has no separate text. */
    zeroError?: string
    /** Command and note shown in the unknown-option hint, e.g. `/feature 10 "-urgent fix"`. */
    dashNoteExample: string
}

/**
 * Parse `<number> [-show] [note]` (and the end word when the command has one).
 * -show / -print / -dry (single or double dash) count as a flag only when they are the
 * exact first parameter after the number. An unquoted note starting with a dash is a
 * usage error (quote it); a dash word later in the note is plain text.
 */
export function parseCommandArgs(args: string, rules: ArgParseRules): ParsedArgs {
    const raw = args.trim()
    if (rules.endWord !== undefined && raw === rules.endWord) return { number: 0, note: undefined, showOnly: false, error: null }

    // The number must stand alone: a flag or note glued to it (e.g. "42-show") is a usage error.
    const pattern = rules.number === "integer" ? /^([0-9]+)(?:\s+(.*))?$/ : /^([0-9]+(?:\.[0-9]+)?)(?:\s+(.*))?$/
    const match = raw.match(pattern)
    if (!match) return { number: -1, note: undefined, showOnly: false, error: rules.usageError }

    const number = rules.number === "integer" ? parseInt(match[1], 10) : parseFloat(match[1])
    if (number <= 0) return { number: -1, note: undefined, showOnly: false, error: rules.zeroError ?? rules.usageError }

    let notePart = (match[2] ?? "").trim()
    const flagMatch = notePart.match(/^--?(show|print|dry)(?=\s|$)\s*(.*)$/)
    const showOnly = flagMatch !== null
    if (flagMatch) notePart = (flagMatch[2] ?? "").trim()
    // A mistyped flag (e.g. "-shwo") must not silently become a note and start a real task.
    if (notePart.startsWith("-")) {
        const token = notePart.split(/\s/)[0]
        return {
            number: -1,
            note: undefined,
            showOnly: false,
            error: `❌ Unknown option "${token}". The only flags are -show/-print/-dry, right after the number. For a note starting with a dash, quote it: ${rules.dashNoteExample}`,
        }
    }

    // Strip surrounding quotes if present
    let note: string | undefined = notePart || undefined
    if (note && ((note.startsWith('"') && note.endsWith('"')) || (note.startsWith("'") && note.endsWith("'")))) {
        note = note.slice(1, -1).trim()
    }

    return { number, note, showOnly, error: null }
}
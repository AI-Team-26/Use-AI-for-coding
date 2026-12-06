# Extensions

## Implement an extension

Add TypeScript types to the extensions for code syntax help and check.  
```bash 
cd for_docker_volume/extensions
pnpm add -D @earendil-works/pi-coding-agent typescript
pnpm add -D @earendil-works/pi-coding-agent@<specific-version> typescript
```


## Known xtensions

### Third party

- [pi-token-speed](https://github.com/gsanhueza/pi-token-speed)
  ``pi install https://github.com/gsanhueza/pi-token-speed``
  Displays tokens-per-second (tok/s) in the footer with colored text reflecting high or low speed. 

- [pi-llama-cpp-stats](https://pi.dev/packages/pi-llama-cpp-stats)
  ``pi install npm:pi-llama-cpp-stats``
  Shows a progress bar and and estimation of duration when llama.cpp is "Prefilling".

### Mine

- [pi.extension.agent-status](https://github.com/AI-Team-26/pi.extension.agent-status)
  ``pi install [npm:pi-idle](https://github.com/AI-Team-26/pi.extension.agent-status)``
  Shows a ✓ checkmark in the terminal title when Pi is idle and displays a spinner while Pi is actively working.
  It also show the agent name first character (emoji) in the title bar.

- agent-name
  Show the Agent name (from env Pi_AGENT_NAME) in the footer

- git-info
  Show the current Git repository as `<owner>/<repo> (<branch>)` in the footer,
  with the owner and the repo name rendered in different colors.
  Falls back to branch-only display when the remote cannot be resolved (a warning is shown).

- todo
  Add the `/todo` command that shows the TODO.md file on hte UI and ask the agent to check it ans propose the next step.
  Before reading, it fetch latest main branch so the shown backlog is always loaded from a up to date TODO.
  It also ask the Agent to look for unfinished jobs and open PRs.
  
- todo-task
  ASk the agent to implements a feature or a bugfix from the TODO backlog and measures elapsed time.
  Usage:
  - `/feature <number> [note]` — starts implementing feature N (float numeration supported, e.g. `/feature 7.1`).
  - `/bugfix <number> [note]`  — starts implementing a fix for Bug N.
  - `/feature <number> -show [note]` — only prints the task prompt in the transcript, starts nothing (also `-print`/`-dry`, double dash accepted; same for `/bugfix`). The flag counts only as the exact first parameter after the number. A note that starts with a dash must be quoted.
  - `/pr [number]`             — starts scheduled check for PR.
  Note: `/bug` is Pi's built-in command that reports a bug to the Pi developers; the task command here is `/bugfix`.
  
  Before the agent starts, fetch the latest main branch so the TODO is up to date.
  Writes START/END timestamps and elapsed minutes to `~/.pi/agent/feature-times/feature_<N>.txt`.
  Also tracks model name and token usage.
  Injects follow-up message to write timing into the PR.
  Completion marker: `[FEATURE N COMPLETED]`/`[BUGFIX N COMPLETED]`

- pr-review
  Add the `/review` command to start a fresh session for reviewing a GitHub PR.
  Usage:
  -  `/review <pr-number>` — review PR N with no additional note.
  -  `/review <pr-number> <note>` — review PR N with an optional note (supports double/single quotes).
  -  `/review <pr-number> -show [note]` — only prints the review prompt in the transcript, starts nothing (also `-print`/`-dry`, double dash accepted). The flag counts only as the exact first parameter after the number. A note that starts with a dash must be quoted.
  Cleans the session and injects a prompt asking the agent to leave a PR review comment signed with its name.
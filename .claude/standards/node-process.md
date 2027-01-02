# Node.js process, environment and child processes - official standards

> Entries taken from the official Node.js API documentation. Cited by plan sub-tasks (`@references/rules/plan.md` § 4) as `standards/node-process.md` § `<ID>`; read the cited entry only, never the whole file. The rules win: when an entry says `Rule:`, apply the rule section, the entry only gives its official origin. Version and check date: `standards/INDEX.md`.

### PROC-01 - Never pass unsanitized input to a shell

`child_process.exec()` runs its command through a shell, and so does `spawn()` with the `shell` option: never pass unsanitized user input to them, since shell metacharacters can trigger arbitrary command execution.

- Source: https://nodejs.org/docs/latest-v24.x/api/child_process.html#child_processexeccommand-options-callback
- [vérif 2027-01-02]
- Rule: `@references/rules/security.md` § 1. Process execution

### PROC-02 - Spawn without a shell, arguments as an array

`execFile()` and `spawn()` start the file directly, without a shell by default. Passing `args` together with `shell: true` is deprecated.

- Source: https://nodejs.org/docs/latest-v24.x/api/child_process.html#child_processexecfilefile-args-options-callback
- [vérif 2027-01-02]
- Rule: `@references/rules/security.md` § 1. Process execution

### PROC-03 - `.bat` and `.cmd` files on Windows

`.bat` and `.cmd` files are not executable on their own without a terminal, and spawning them with the `shell` option is not recommended (DEP0190). The `sf` CLI shim is such a file: it goes through the runner of its rule.

- Source: https://nodejs.org/docs/latest-v24.x/api/child_process.html#spawning-bat-and-cmd-files-on-windows
- [vérif 2027-01-02]
- Rule: `@references/rules/sf-cli.md` § Principle

### PROC-04 - Listen to `'error'`, read the output on `'close'`

`'error'` is emitted when the process could not be spawned, and `'exit'` may or may not follow it. On `'exit'` the stdio streams may still be open; `'close'` comes after the process has ended and its streams are closed: parse the collected output there.

- Source: https://nodejs.org/docs/latest-v24.x/api/child_process.html#event-close
- [vérif 2027-01-02]
- Rule: `@references/rules/sf-cli.md` § Principle

### PROC-05 - Always consume the output of a child process

The pipes of a child process have a limited capacity: if its `stdout` is not read, the child blocks once the pipe is full. Use `stdio: 'ignore'` for an output that is not consumed.

- Source: https://nodejs.org/docs/latest-v24.x/api/child_process.html#child-process
- [vérif 2027-01-02]

### PROC-06 - One spelling per environment variable on Windows

On Windows, environment variables are case-insensitive: when `env` holds several spellings of one key (`PATH` and `Path`), only the first in lexicographic order reaches the child process.

- Source: https://nodejs.org/docs/latest-v24.x/api/child_process.html#child-process
- [vérif 2027-01-02]

### PROC-07 - Set `process.exitCode`, let the process end

`process.exit()` ends the process even when asynchronous writes to `stdout` or `stderr` are still pending, so output can be lost. Set `process.exitCode` and let the event loop empty.

- Source: https://nodejs.org/docs/latest-v24.x/api/process.html#processexitcode
- [vérif 2027-01-02]
- Rule: `@references/rules/cli.md` § Exit-code contract

### PROC-08 - Exit codes Node.js already uses

Node.js exits with `1` on an uncaught exception, `9` on an invalid option, `13` when a top-level `await` never settles, and `128` plus the signal number on a fatal signal.

- Source: https://nodejs.org/docs/latest-v24.x/api/process.html#exit-codes
- [vérif 2027-01-02]
- Rule: `@references/rules/cli.md` § Exit-code contract

### PROC-09 - `uncaughtException` is a last resort

The `'uncaughtException'` handler is a last-resort mechanism: it is not safe to resume normal operation after it; use it for synchronous cleanup before the process shuts down.

- Source: https://nodejs.org/docs/latest-v24.x/api/process.html#warning-using-uncaughtexception-correctly
- [vérif 2027-01-02]
- Rule: `@references/rules/errors.md` § Global handler

### PROC-10 - A rejection nobody handles becomes an exception

`'unhandledRejection'` is emitted when a promise is rejected without a handler within a turn of the event loop; without a listener for it, the rejection is raised as an uncaught exception.

- Source: https://nodejs.org/docs/latest-v24.x/api/process.html#event-unhandledrejection
- [vérif 2027-01-02]
- Rule: `@references/rules/errors.md` § Global handler

### PROC-11 - Writes to `stdout` and `stderr` may be asynchronous

Writes are synchronous to a file; to a terminal they are asynchronous on Windows and synchronous on POSIX; to a pipe, synchronous on Windows and asynchronous on POSIX.

- Source: https://nodejs.org/docs/latest-v24.x/api/process.html#a-note-on-process-io
- [vérif 2027-01-02]
- Rule: `@references/rules/cli.md` § stdout = data

### PROC-12 - Test `isTTY` on the stream concerned

`isTTY` tells whether one stream is connected to a terminal: `stdin` can be piped while `stdout` is a terminal, so test the stream that is read or written.

- Source: https://nodejs.org/docs/latest-v24.x/api/process.html#a-note-on-process-io
- [vérif 2027-01-02]
- Rule: `@references/rules/cli.md` § Execution modes

### PROC-13 - Signals on Windows

`'SIGINT'` from the terminal (Ctrl+C) is supported on every platform. Windows has no signals otherwise: sending `SIGINT`, `SIGTERM` or `SIGKILL` to a process ends it unconditionally.

- Source: https://nodejs.org/docs/latest-v24.x/api/process.html#signal-events
- [vérif 2027-01-02]

### PROC-14 - The environment wins over the `.env` file

When a variable is defined both in the environment and in the file given to `--env-file`, the value of the environment takes precedence; a missing file is an error, unless `--env-file-if-exists` is used.

- Source: https://nodejs.org/docs/latest-v24.x/api/cli.html#--env-filefile
- [vérif 2027-01-02]
- Rule: `@references/rules/config.md` § .env

### PROC-15 - Every `.env` value is a string

Node.js reads every value of a `.env` file as text: convert and validate a number, a boolean or an enumerated value. A `#` starts a comment, except inside quotes.

- Source: https://nodejs.org/docs/latest-v24.x/api/environment_variables.html#variable-values
- [vérif 2027-01-02]
- Rule: `@references/rules/security.md` § 2. Input validation

### PROC-16 - `util.parseArgs` is strict by default

With `strict: true`, the default, `util.parseArgs()` throws on an unknown argument or on a value that does not match its `type`; positional arguments need `allowPositionals`, and `--no-<flag>` needs `allowNegative`.

- Source: https://nodejs.org/docs/latest-v24.x/api/util.html#utilparseargsconfig
- [vérif 2027-01-02]
- Rule: `@references/rules/cli.md` § The program

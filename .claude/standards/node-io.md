# Node.js files, streams, errors and modules - official standards

> Entries taken from the official Node.js API documentation. Cited by plan sub-tasks (`@references/rules/plan.md` § 4) as `standards/node-io.md` § `<ID>`; read the cited entry only, never the whole file. The rules win: when an entry says `Rule:`, apply the rule section, the entry only gives its official origin. Version and check date: `standards/INDEX.md`.

### IO-01 - `path.join` normalizes and needs strings

`path.join()` joins its segments and normalizes the result; it throws a `TypeError` if a segment is not a string.

- Source: https://nodejs.org/docs/latest-v24.x/api/path.html#pathjoinpaths
- [vérif 2027-01-02]

### IO-02 - `path.resolve` builds an absolute path

`path.resolve()` processes its arguments from right to left until it has built an absolute path, and falls back on the current working directory.

- Source: https://nodejs.org/docs/latest-v24.x/api/path.html#pathresolvepaths
- [vérif 2027-01-02]

### IO-03 - `path.isAbsolute` is no traversal guard

`path.isAbsolute()` is not safe for mitigating path traversal: resolve the path, then check that it stays under the allowed directory.

- Source: https://nodejs.org/docs/latest-v24.x/api/path.html#pathisabsolutepath
- [vérif 2027-01-02]
- Rule: `@references/rules/security.md` § 3. File paths

### IO-04 - Windows and POSIX paths

`path` behaves according to the current OS; use `path.win32` or `path.posix` when a result must not depend on it.

- Source: https://nodejs.org/docs/latest-v24.x/api/path.html#windows-vs-posix
- [vérif 2027-01-02]

### IO-05 - Open the file, do not test it first

Checking a file with `fsPromises.access()` before opening it is a race condition: open, read or write it directly and handle the error.

- Source: https://nodejs.org/docs/latest-v24.x/api/fs.html#fspromisesaccesspath-mode
- [vérif 2027-01-02]

### IO-06 - `mkdir` with `recursive`

`fsPromises.mkdir()` with `recursive: true` creates the parent folders and does not reject when the folder already exists.

- Source: https://nodejs.org/docs/latest-v24.x/api/fs.html#fspromisesmkdirpath-options
- [vérif 2027-01-02]
- Rule: `@references/rules/security.md` § 3. File paths

### IO-07 - Unique temporary folder with `mkdtemp`

`fsPromises.mkdtemp()` creates a uniquely named folder by adding six random characters to the given prefix. `fsPromises.rm()` with `force: true` ignores a path that does not exist, which suits a cleanup in `finally`.

- Source: https://nodejs.org/docs/latest-v24.x/api/fs.html#fspromisesmkdtempprefix-options
- [vérif 2027-01-02]
- Rule: `@references/rules/sf-cli.md` § Windows command-line length

### IO-08 - One write at a time per file

Calling `fsPromises.writeFile()` several times on the same file without waiting for the previous promise is unsafe.

- Source: https://nodejs.org/docs/latest-v24.x/api/fs.html#fspromiseswritefilefile-data-options
- [vérif 2027-01-02]

### IO-09 - Stop writing when `write()` returns `false`

`writable.write()` returns `false` once the internal buffer reaches `highWaterMark`: stop writing until the `'drain'` event.

- Source: https://nodejs.org/docs/latest-v24.x/api/stream.html#writablewritechunk-encoding-callback
- [vérif 2027-01-02]
- Rule: `@references/rules/output.md` § Large result sets

### IO-10 - Connect streams with `pipeline`

`stream.pipeline()` forwards the errors and destroys the streams when one fails; `readable.pipe()` leaves the destination open when the source fails, so each stream has to be closed by hand.

- Source: https://nodejs.org/docs/latest-v24.x/api/stream.html#streampipelinesource-transforms-destination-callback
- [vérif 2027-01-02]
- Rule: `@references/rules/output.md` § Large result sets

### IO-11 - `stdout` and `stderr` stay open

`process.stdout` and `process.stderr` are never closed by `readable.pipe()` before the process exits, whatever its options.

- Source: https://nodejs.org/docs/latest-v24.x/api/stream.html#readablepipedestination-options
- [vérif 2027-01-02]
- Rule: `@references/rules/output.md` § Anti-patterns

### IO-12 - Identify an error by its `code`

`error.code` is the most stable way to identify a Node.js error; `error.message` may change in any version: never test the text of a message.

- Source: https://nodejs.org/docs/latest-v24.x/api/errors.html#errorcode
- [vérif 2027-01-02]
- Rule: `@references/rules/sf-cli.md` § Principle

### IO-13 - Keep the original error in `cause`

When an error is caught and a new one is thrown, pass the first one as `new Error(message, { cause })` to keep access to it.

- Source: https://nodejs.org/docs/latest-v24.x/api/errors.html#errorcause
- [vérif 2027-01-02]

### IO-14 - An `'error'` event escapes `try...catch`

An error emitted through the `'error'` event of an emitter (stream, child process) is thrown after the calling code has exited, so `try...catch` does not catch it: add a listener.

- Source: https://nodejs.org/docs/latest-v24.x/api/errors.html#error-propagation-and-interception
- [vérif 2027-01-02]

### IO-15 - No `__dirname` in an ES module

`__filename` and `__dirname` do not exist in ES modules: use `import.meta.filename` and `import.meta.dirname`, present on `file:` modules only.

- Source: https://nodejs.org/docs/latest-v24.x/api/esm.html#no-__filename-or-__dirname
- [vérif 2027-01-02]

### IO-16 - Built-in modules through `node:`

The `node:` scheme loads a built-in module by an absolute, unambiguous URL (`node:fs/promises`).

- Source: https://nodejs.org/docs/latest-v24.x/api/esm.html#node-imports
- [vérif 2027-01-02]

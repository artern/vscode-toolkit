# VS Code Toolkit

A growing collection of small productivity utilities for VS Code.

## Features

### 1. Text Transform (editor right-click menu)

Right-click in any text editor to find a **Transform** submenu with:

| Menu item | Action |
|-----------|--------|
| To Uppercase | Convert selection to UPPERCASE |
| To Lowercase | Convert selection to lowercase |

Delegates to VS Code built-in commands, so multi-cursor and column selection work as expected.

---

### 2. Generate Method Params Global (Java)

**Requires:** [Language Support for Java™ by Red Hat](https://marketplace.visualstudio.com/items?itemName=redhat.java)

Run via **Command Palette** (`⇧⌘P`):

```
Toolkit: Java: Generate Method Params Global
```

This writes the following setting into the JDT workspace preferences file and triggers a Java configuration refresh:

```
org.eclipse.jdt.core.compiler.codegen.methodParameters=generate
```

**Target file:**
```
~/Library/Application Support/Code/User/globalStorage/redhat.java/jdt_ws/
  .metadata/.plugins/org.eclipse.core.runtime/.settings/org.eclipse.jdt.core.prefs
```

The write is **idempotent** — running the command again will not duplicate the entry.  
If the Java LS refresh command is unavailable, you will be prompted to reload the window.

---

### 3. Add To Gradle Nested Projects (Explorer)

**Requires:** [Gradle for Java](https://marketplace.visualstudio.com/items?itemName=vscjava.vscode-gradle)

Right-click one or more folders in the Explorer sidebar and select:

```
Add To Gradle Nested Projects
```

The selected folders are merged (with deduplication) into the **workspace-level** `gradle.nestedProjects` setting.  
Paths are stored **relative to their workspace folder**, making the setting shareable across machines.

> **Note:** The command only appears when the Gradle for Java extension is installed.

---

## Extension Architecture

```
src/
  extension.ts              # Activation entry point; detects optional deps and sets context keys
  commands/
    textTransform.ts        # Feature 1: Text transform submenu wrappers
    javaUtils.ts            # Feature 2: Java prefs file mutation
    gradleUtils.ts          # Feature 3: gradle.nestedProjects settings update
```

## Adding New Utilities

1. Create a new file under `src/commands/` (or a new `src/services/` module if it needs shared state).
2. Register your command(s) in that file, following the existing `register*Commands(context, ...)` pattern.
3. Call your register function from `src/extension.ts`.
4. Declare the command in `package.json` under `contributes.commands`.
5. If the command needs a menu entry, add it under `contributes.menus` (and `contributes.submenus` if a new submenu is needed).
6. All user-visible command titles should use the `"Toolkit"` or `"Toolkit: <Category>"` category prefix.

## Building

```bash
nvm use 20
pnpm install
pnpm build       # one-shot build to out/
pnpm watch       # incremental watch mode
```

## License

MIT

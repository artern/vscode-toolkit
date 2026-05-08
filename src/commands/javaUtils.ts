import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

const WORKSPACE_PREFS_RELATIVE_PATH = path.join(
  '.metadata',
  '.plugins',
  'org.eclipse.core.runtime',
  '.settings',
  'org.eclipse.jdt.core.prefs'
);

const METHOD_PARAMS_KEY = 'org.eclipse.jdt.core.compiler.codegen.methodParameters';
const METHOD_PARAMS_VALUE = `${METHOD_PARAMS_KEY}=generate`;

export function registerJavaCommands(
  context: vscode.ExtensionContext,
  javaExtInstalled: boolean
): void {
  const cmd = vscode.commands.registerCommand(
    'toolkit.generateMethodParamsGlobal',
    async () => {
      if (!javaExtInstalled) {
        await vscode.window.showErrorMessage(
          'Toolkit: Red Hat Java extension (redhat.java) is not installed.'
        );
        return;
      }

      const prefsPath = await resolveJavaPrefsPath();
      if (!prefsPath) {
        await vscode.window.showErrorMessage(
          'Toolkit: Could not locate Red Hat Java jdt workspace prefs file. ' +
            'Please open a Java workspace and wait for redhat.java to initialize.'
        );
        return;
      }

      try {
        await ensureMethodParamsConfig(prefsPath);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await vscode.window.showErrorMessage(`Toolkit: Failed to update prefs — ${message}`);
        return;
      }

      await vscode.window.showInformationMessage(
        'Toolkit: methodParameters=generate written to global Java prefs. Reloading window...'
      );
      await vscode.commands.executeCommand('workbench.action.reloadWindow');
    }
  );

  context.subscriptions.push(cmd);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function resolveJavaPrefsPath(): Promise<string | undefined> {
  const fromCommand = await resolvePrefsPathFromJavaCommand();
  if (fromCommand) {
    return fromCommand;
  }

  const fromWorkspaceStorage = resolvePrefsPathFromWorkspaceStorage();
  if (fromWorkspaceStorage) {
    return fromWorkspaceStorage;
  }

  return undefined;
}

async function resolvePrefsPathFromJavaCommand(): Promise<string | undefined> {
  try {
    // Internal redhat.java command that returns its current jdt workspace path.
    const workspacePath = await vscode.commands.executeCommand<string>('_java.workspace.path');
    if (!workspacePath) {
      return undefined;
    }

    return path.join(workspacePath, WORKSPACE_PREFS_RELATIVE_PATH);
  } catch {
    return undefined;
  }
}

function resolvePrefsPathFromWorkspaceStorage(): string | undefined {
  const roots = getWorkspaceStorageRoots();
  const matches: { prefsPath: string; mtimeMs: number }[] = [];

  for (const root of roots) {
    if (!fs.existsSync(root)) {
      continue;
    }

    let children: string[] = [];
    try {
      children = fs.readdirSync(root);
    } catch {
      continue;
    }

    for (const child of children) {
      const prefsPath = path.join(
        root,
        child,
        'redhat.java',
        'jdt_ws',
        WORKSPACE_PREFS_RELATIVE_PATH
      );

      if (!fs.existsSync(prefsPath)) {
        continue;
      }

      let mtimeMs = 0;
      try {
        mtimeMs = fs.statSync(prefsPath).mtimeMs;
      } catch {
        mtimeMs = 0;
      }

      matches.push({ prefsPath, mtimeMs });
    }
  }

  if (!matches.length) {
    return undefined;
  }

  matches.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return matches[0].prefsPath;
}

function getWorkspaceStorageRoots(): string[] {
  const home = process.env.HOME ?? process.env.USERPROFILE;
  const appData = process.env.APPDATA;

  const roots = new Set<string>();
  if (!home) {
    return [];
  }

  // Stable VS Code family locations.
  roots.add(path.join(home, 'Library', 'Application Support', 'Code', 'User', 'workspaceStorage'));
  roots.add(path.join(home, 'Library', 'Application Support', 'Code - Insiders', 'User', 'workspaceStorage'));
  roots.add(path.join(home, '.config', 'Code', 'User', 'workspaceStorage'));
  roots.add(path.join(home, '.config', 'Code - Insiders', 'User', 'workspaceStorage'));
  roots.add(path.join(home, '.config', 'VSCodium', 'User', 'workspaceStorage'));

  if (appData) {
    roots.add(path.join(appData, 'Code', 'User', 'workspaceStorage'));
    roots.add(path.join(appData, 'Code - Insiders', 'User', 'workspaceStorage'));
    roots.add(path.join(appData, 'VSCodium', 'User', 'workspaceStorage'));
  }

  return Array.from(roots);
}

async function ensureMethodParamsConfig(prefsPath: string): Promise<void> {
  const dir = path.dirname(prefsPath);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  let content = '';
  if (fs.existsSync(prefsPath)) {
    content = fs.readFileSync(prefsPath, 'utf8');
  }

  // Idempotent: skip if key already present with any value.
  const lines = content.split('\n');
  const alreadySet = lines.some((l) => l.trimStart().startsWith(METHOD_PARAMS_KEY + '='));

  if (alreadySet) {
    // Replace the existing line with the desired value.
    const updated = lines
      .map((l) =>
        l.trimStart().startsWith(METHOD_PARAMS_KEY + '=') ? METHOD_PARAMS_VALUE : l
      )
      .join('\n');
    fs.writeFileSync(prefsPath, updated, 'utf8');
    return;
  }

  // Append, ensuring file ends with a newline before the new entry.
  const separator = content.length > 0 && !content.endsWith('\n') ? '\n' : '';
  fs.writeFileSync(prefsPath, content + separator + METHOD_PARAMS_VALUE + '\n', 'utf8');
}

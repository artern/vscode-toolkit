import * as vscode from 'vscode';
import * as path from 'path';

export function registerGradleCommands(
  context: vscode.ExtensionContext,
  gradleExtInstalled: boolean
): void {
  const cmd = vscode.commands.registerCommand(
    'toolkit.addToGradleNestedProjects',
    async (resource: vscode.Uri | undefined, selectedResources: vscode.Uri[] | undefined) => {
      if (!gradleExtInstalled) {
        await vscode.window.showErrorMessage(
          'Toolkit: Gradle for Java extension (vscjava.vscode-gradle) is not installed.'
        );
        return;
      }

      if (!vscode.workspace.workspaceFolders?.length) {
        await vscode.window.showErrorMessage(
          'Toolkit: No workspace is open. gradle.nestedProjects requires a workspace.'
        );
        return;
      }

      // Collect selected URIs (multi-select passes selectedResources, single passes resource).
      const uris =
        selectedResources && selectedResources.length > 0
          ? selectedResources
          : resource
            ? [resource]
            : [];

      if (uris.length === 0) {
        await vscode.window.showErrorMessage('Toolkit: No folders selected.');
        return;
      }

      const relativePaths = resolveRelativePaths(uris);
      if (relativePaths.length === 0) {
        await vscode.window.showErrorMessage(
          'Toolkit: Selected items could not be resolved to paths within the current workspace.'
        );
        return;
      }

      await mergeIntoNestedProjects(relativePaths);

      await vscode.window.showInformationMessage(
        `Toolkit: Added ${relativePaths.length} folder(s) to gradle.nestedProjects.`
      );
    }
  );

  context.subscriptions.push(cmd);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function resolveRelativePaths(uris: vscode.Uri[]): string[] {
  const result: string[] = [];

  for (const uri of uris) {
    const wsFolder = vscode.workspace.getWorkspaceFolder(uri);
    if (!wsFolder) {
      // Uri is not inside any workspace folder — skip with a warning logged.
      console.warn(`toolkit: ${uri.fsPath} is outside the workspace, skipping.`);
      continue;
    }

    // Build a path relative to the workspace folder.
    const rel = path.relative(wsFolder.uri.fsPath, uri.fsPath);
    // Normalise separators to forward-slash for cross-platform settings compatibility.
    result.push(rel.split(path.sep).join('/'));
  }

  return result;
}

async function mergeIntoNestedProjects(newPaths: string[]): Promise<void> {
  const config = vscode.workspace.getConfiguration('gradle');
  const existing = config.get<string[]>('nestedProjects', []);

  const merged = Array.from(new Set([...existing, ...newPaths]));

  await config.update('nestedProjects', merged, vscode.ConfigurationTarget.Workspace);
}

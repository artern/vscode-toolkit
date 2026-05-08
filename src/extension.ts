import * as vscode from 'vscode';
import { registerTextTransformCommands } from './commands/textTransform';
import { registerJavaCommands } from './commands/javaUtils';
import { registerGradleCommands } from './commands/gradleUtils';

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  // Detect optional dependency extensions and set context keys for when-clauses.
  const gradleExt = vscode.extensions.getExtension('vscjava.vscode-gradle');
  const javaExt = vscode.extensions.getExtension('redhat.java');

  await vscode.commands.executeCommand(
    'setContext',
    'toolkit.gradleExtensionActive',
    !!gradleExt
  );
  await vscode.commands.executeCommand(
    'setContext',
    'toolkit.javaExtensionActive',
    !!javaExt
  );

  registerTextTransformCommands(context);
  registerJavaCommands(context, !!javaExt);
  registerGradleCommands(context, !!gradleExt);
}

export function deactivate(): void {
  // No-op
}

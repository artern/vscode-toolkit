import * as vscode from 'vscode';

export function registerTextTransformCommands(context: vscode.ExtensionContext): void {
  // These commands are thin wrappers that delegate to VS Code built-ins.
  // The built-ins handle the actual text transformation on whatever is selected.
  const toUppercase = vscode.commands.registerCommand('toolkit.transformToUppercase', () => {
    vscode.commands.executeCommand('editor.action.transformToUppercase');
  });

  const toLowercase = vscode.commands.registerCommand('toolkit.transformToLowercase', () => {
    vscode.commands.executeCommand('editor.action.transformToLowercase');
  });

  context.subscriptions.push(toUppercase, toLowercase);
}

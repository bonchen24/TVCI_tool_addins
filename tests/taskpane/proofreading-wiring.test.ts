import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const appPath = path.resolve(__dirname, "../../src/taskpane/App.tsx");
const appSource = ts.createSourceFile(
  appPath,
  fs.readFileSync(appPath, "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);

function findNamedVariable(name: string): ts.VariableDeclaration | undefined {
  let found: ts.VariableDeclaration | undefined;
  const visit = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) {
      found = node;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(appSource);
  return found;
}

function findCalls(root: ts.Node, name: string): ts.CallExpression[] {
  const calls: ts.CallExpression[] = [];
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node)
      && ts.isIdentifier(node.expression)
      && node.expression.text === name
    ) {
      calls.push(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(root);
  return calls;
}

describe("proofreading caller wiring", () => {
  it("validates the same source sent to AI before publishing the revised text", () => {
    const handler = findNamedVariable("handleProofread");
    expect(handler?.initializer).toBeDefined();
    if (!handler?.initializer) throw new Error("handleProofread is missing.");

    const requestCalls = findCalls(handler, "requestAiPromptDirect");
    const promptCalls = findCalls(handler, "buildProofreadingPrompt");
    const parserCalls = findCalls(handler, "parseProofreadingResult");
    const resultCalls = findCalls(handler, "setProofreadingResult");
    const previewCalls = findCalls(handler, "setAiPreview");

    expect(requestCalls).toHaveLength(1);
    expect(promptCalls).toHaveLength(1);
    expect(parserCalls).toHaveLength(1);
    expect(resultCalls).toHaveLength(1);
    expect(previewCalls).toHaveLength(1);

    const requestPrompt = requestCalls[0].arguments[1];
    const promptCall = promptCalls[0];
    const promptSource = promptCall.arguments[0];
    const parserCall = parserCalls[0];
    expect(ts.isCallExpression(requestPrompt)).toBe(true);
    expect(requestPrompt.getText(appSource)).toBe(promptCall.getText(appSource));
    expect(ts.isIdentifier(promptSource) && promptSource.text).toBe("source");
    expect(parserCall.arguments.map((argument) => argument.getText(appSource))).toEqual(["raw", "source"]);
    expect(parserCall.getStart(appSource)).toBeLessThan(resultCalls[0].getStart(appSource));
    expect(parserCall.getStart(appSource)).toBeLessThan(previewCalls[0].getStart(appSource));
  });
});

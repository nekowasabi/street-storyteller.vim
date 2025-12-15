/**
 * Story Validate Command
 * 現在のファイルの整合性チェックを実行
 */

import { type Denops, fn } from "../deps.ts";
import {
  buildMessages,
  callOpenrouter,
  type OpenrouterConfig,
} from "../api/openrouter.ts";
import { VALIDATE_SYSTEM_PROMPT } from "../prompts.ts";
import { showFloatWindow } from "../ui/float_window.ts";

interface ValidationResult {
  type: "success" | "error";
  diagnostics?: Array<{
    file: string;
    line: number;
    column: number;
    message: string;
    severity: string;
  }>;
  message?: string;
}

/**
 * 検証コマンドを実行
 */
export async function executeValidate(
  denops: Denops,
  config: OpenrouterConfig,
): Promise<void> {
  try {
    // ローディング表示
    await denops.cmd('echo "Story Validate: 検証中..."');

    // 現在のファイルパスを取得
    const filepath = await fn.expand(denops, "%:p") as string;

    if (!filepath) {
      await denops.cmd('echohl WarningMsg | echo "ファイルが開かれていません" | echohl None');
      return;
    }

    // storyteller lsp validate を実行
    const result = await runValidation(filepath);

    if (result.type === "success" && (!result.diagnostics || result.diagnostics.length === 0)) {
      await showFloatWindow(denops, "✅ 整合性チェック完了\n\n問題は見つかりませんでした。", {
        title: "Story Validate",
      });
      return;
    }

    if (result.diagnostics && result.diagnostics.length > 0) {
      // quickfixリストに設定
      await setQuickfixList(denops, result.diagnostics);

      // AI解説を取得
      const diagnosticsStr = result.diagnostics
        .map((d) => `${d.file}:${d.line}:${d.column} [${d.severity}] ${d.message}`)
        .join("\n");

      const messages = buildMessages(
        VALIDATE_SYSTEM_PROMPT,
        `以下の診断結果について解説してください:\n\n${diagnosticsStr}`,
      );

      const response = await callOpenrouter({
        config,
        messages,
        maxTokens: 1024,
        temperature: 0.5,
      });

      await showFloatWindow(denops, response.content, {
        title: "Story Validate",
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error
      ? error.message
      : "Unknown error";
    await denops.cmd(`echohl ErrorMsg | echo "Error: ${errorMessage}" | echohl None`);
  }
}

/**
 * storyteller lsp validate を実行
 */
async function runValidation(filepath: string): Promise<ValidationResult> {
  try {
    const process = new Deno.Command("storyteller", {
      args: ["lsp", "validate", "--path", filepath, "--json"],
      stdout: "piped",
      stderr: "piped",
    });

    const { success, stdout, stderr } = await process.output();

    if (!success) {
      const errorText = new TextDecoder().decode(stderr);
      return {
        type: "error",
        message: errorText || "Validation failed",
      };
    }

    const output = new TextDecoder().decode(stdout);

    try {
      const data = JSON.parse(output);
      return {
        type: "success",
        diagnostics: data.diagnostics ?? [],
      };
    } catch {
      // JSON解析に失敗した場合、テキストとして扱う
      return {
        type: "success",
        diagnostics: [],
        message: output,
      };
    }
  } catch (error) {
    // storytellerコマンドが見つからない等
    return {
      type: "error",
      message: error instanceof Error ? error.message : "Failed to run storyteller",
    };
  }
}

/**
 * quickfixリストに診断結果を設定
 */
async function setQuickfixList(
  denops: Denops,
  diagnostics: Array<{
    file: string;
    line: number;
    column: number;
    message: string;
    severity: string;
  }>,
): Promise<void> {
  const qflist = diagnostics.map((d) => ({
    filename: d.file,
    lnum: d.line,
    col: d.column,
    text: `[${d.severity}] ${d.message}`,
    type: d.severity === "Error" ? "E" : d.severity === "Warning" ? "W" : "I",
  }));

  await fn.setqflist(denops, qflist, "r");
  await denops.cmd("copen");
}

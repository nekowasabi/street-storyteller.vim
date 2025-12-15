/**
 * Story Ask Command
 * 自由な質問をAIに投げかける
 */

import { type Denops } from "../deps.ts";
import {
  buildMessages,
  callOpenrouter,
  type OpenrouterConfig,
} from "../api/openrouter.ts";
import {
  collectFullContext,
  formatContext,
} from "../context/collector.ts";
import { ASK_SYSTEM_PROMPT } from "../prompts.ts";
import { showFloatWindow } from "../ui/float_window.ts";

/**
 * 質問コマンドを実行
 */
export async function executeAsk(
  denops: Denops,
  config: OpenrouterConfig,
  question: string,
): Promise<void> {
  try {
    if (!question || question.trim() === "") {
      await denops.cmd('echohl WarningMsg | echo "質問を入力してください" | echohl None');
      return;
    }

    // ローディング表示
    await denops.cmd('echo "Story Ask: 回答を生成中..."');

    // コンテキスト収集
    const context = await collectFullContext(denops, { includeProject: false });
    const contextStr = formatContext(context);

    // メッセージ構築
    const messages = buildMessages(
      ASK_SYSTEM_PROMPT,
      question,
      contextStr,
    );

    // API呼び出し
    const response = await callOpenrouter({
      config,
      messages,
      maxTokens: 1024,
      temperature: 0.7,
    });

    // 結果表示
    await showFloatWindow(denops, response.content, {
      title: "Story Ask",
    });
  } catch (error) {
    const errorMessage = error instanceof Error
      ? error.message
      : "Unknown error";
    await denops.cmd(`echohl ErrorMsg | echo "Error: ${errorMessage}" | echohl None`);
  }
}

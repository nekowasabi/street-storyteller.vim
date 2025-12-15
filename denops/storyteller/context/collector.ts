/**
 * Context Collector
 * バッファ情報、LSP診断、プロジェクト情報を収集
 */

import { type Denops, fn } from "../deps.ts";

export interface BufferContext {
  filename: string;
  content: string;
  cursorLine: number;
  cursorCol: number;
  filetype: string;
  lineCount: number;
}

export interface DiagnosticInfo {
  line: number;
  col: number;
  message: string;
  severity: string;
}

export interface ProjectInfo {
  characters: CharacterSummary[];
  settings: SettingSummary[];
  hasProject: boolean;
}

export interface CharacterSummary {
  id: string;
  name: string;
  role: string;
  summary: string;
}

export interface SettingSummary {
  id: string;
  name: string;
  type: string;
  summary: string;
}

export interface StorytellerContext {
  buffer: BufferContext;
  diagnostics: DiagnosticInfo[];
  project?: ProjectInfo;
  selection?: string;
}

/**
 * 現在のバッファ情報を収集
 */
export async function collectBufferContext(
  denops: Denops,
): Promise<BufferContext> {
  const [filename, cursorPos, filetype, lines] = await Promise.all([
    fn.expand(denops, "%:p") as Promise<string>,
    fn.getcurpos(denops) as Promise<number[]>,
    fn.getbufvar(denops, "%", "&filetype") as Promise<string>,
    fn.getline(denops, 1, "$") as Promise<string[]>,
  ]);

  return {
    filename: filename,
    content: lines.join("\n"),
    cursorLine: cursorPos[1],
    cursorCol: cursorPos[2],
    filetype: filetype,
    lineCount: lines.length,
  };
}

/**
 * ビジュアル選択範囲を取得
 */
export async function getVisualSelection(
  denops: Denops,
): Promise<string | undefined> {
  try {
    const [startPos, endPos] = await Promise.all([
      fn.getpos(denops, "'<") as Promise<number[]>,
      fn.getpos(denops, "'>") as Promise<number[]>,
    ]);

    const startLine = startPos[1];
    const endLine = endPos[1];

    if (startLine > 0 && endLine > 0) {
      const lines = await fn.getline(denops, startLine, endLine) as string[];
      return lines.join("\n");
    }
  } catch {
    // Selection not available
  }
  return undefined;
}

/**
 * LSP診断情報を収集
 */
export async function collectDiagnostics(
  denops: Denops,
): Promise<DiagnosticInfo[]> {
  try {
    // Neovimの組み込みLSP診断を取得
    const diagnostics = await denops.call(
      "luaeval",
      "vim.diagnostic.get(0)",
    ) as Array<{
      lnum: number;
      col: number;
      message: string;
      severity: number;
    }>;

    return diagnostics.map((d) => ({
      line: d.lnum + 1,
      col: d.col + 1,
      message: d.message,
      severity: severityToString(d.severity),
    }));
  } catch {
    return [];
  }
}

function severityToString(severity: number): string {
  switch (severity) {
    case 1:
      return "Error";
    case 2:
      return "Warning";
    case 3:
      return "Info";
    case 4:
      return "Hint";
    default:
      return "Unknown";
  }
}

/**
 * storyteller CLIからプロジェクト情報を取得
 */
export async function collectProjectInfo(): Promise<ProjectInfo | undefined> {
  try {
    const process = new Deno.Command("storyteller", {
      args: ["meta", "check", "--json"],
      stdout: "piped",
      stderr: "piped",
    });

    const { success, stdout } = await process.output();

    if (!success) {
      return { characters: [], settings: [], hasProject: false };
    }

    const output = new TextDecoder().decode(stdout);
    const data = JSON.parse(output);

    // プロジェクト情報をパース（CLIの出力形式に依存）
    return {
      characters: data.characters ?? [],
      settings: data.settings ?? [],
      hasProject: true,
    };
  } catch {
    return undefined;
  }
}

/**
 * 完全なコンテキストを収集
 */
export async function collectFullContext(
  denops: Denops,
  options?: { includeProject?: boolean },
): Promise<StorytellerContext> {
  const [buffer, diagnostics, selection] = await Promise.all([
    collectBufferContext(denops),
    collectDiagnostics(denops),
    getVisualSelection(denops),
  ]);

  const context: StorytellerContext = {
    buffer,
    diagnostics,
    selection,
  };

  if (options?.includeProject) {
    context.project = await collectProjectInfo();
  }

  return context;
}

/**
 * コンテキストを文字列にフォーマット
 */
export function formatContext(context: StorytellerContext): string {
  const parts: string[] = [];

  // バッファ情報
  parts.push(`### ファイル情報`);
  parts.push(`- ファイル: ${context.buffer.filename}`);
  parts.push(`- カーソル位置: ${context.buffer.cursorLine}行目`);
  parts.push(`- ファイルタイプ: ${context.buffer.filetype}`);

  // 選択範囲
  if (context.selection) {
    parts.push(`\n### 選択テキスト`);
    parts.push("```");
    parts.push(context.selection);
    parts.push("```");
  }

  // バッファ内容（抜粋）
  const lines = context.buffer.content.split("\n");
  const cursorLine = context.buffer.cursorLine;
  const start = Math.max(0, cursorLine - 10);
  const end = Math.min(lines.length, cursorLine + 10);
  const excerpt = lines.slice(start, end).join("\n");

  parts.push(`\n### カーソル周辺のテキスト (${start + 1}-${end}行目)`);
  parts.push("```markdown");
  parts.push(excerpt);
  parts.push("```");

  // 診断情報
  if (context.diagnostics.length > 0) {
    parts.push(`\n### LSP診断 (${context.diagnostics.length}件)`);
    for (const d of context.diagnostics.slice(0, 5)) {
      parts.push(`- [${d.severity}] ${d.line}:${d.col} - ${d.message}`);
    }
    if (context.diagnostics.length > 5) {
      parts.push(`- ... 他${context.diagnostics.length - 5}件`);
    }
  }

  // プロジェクト情報
  if (context.project?.hasProject) {
    parts.push(`\n### プロジェクト情報`);
    parts.push(`- キャラクター: ${context.project.characters.length}名`);
    parts.push(`- 設定: ${context.project.settings.length}件`);

    if (context.project.characters.length > 0) {
      parts.push(`\n#### キャラクター一覧`);
      for (const c of context.project.characters.slice(0, 5)) {
        parts.push(`- **${c.name}** (${c.role}): ${c.summary}`);
      }
    }
  }

  return parts.join("\n");
}

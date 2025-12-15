/**
 * Floating Window UI
 * フローティングウィンドウでの応答表示
 */

import { type Denops, fn } from "../deps.ts";

export interface FloatWindowOptions {
  title?: string;
  width?: number;
  height?: number;
  border?: "single" | "double" | "rounded" | "solid" | "shadow" | "none";
}

/**
 * フローティングウィンドウに内容を表示
 */
export async function showFloatWindow(
  denops: Denops,
  content: string,
  options: FloatWindowOptions = {},
): Promise<void> {
  const {
    title = "Street Storyteller",
    width: userWidth,
    height: userHeight,
    border = "rounded",
  } = options;

  // 設定から幅・高さを取得（ユーザー指定がなければ）
  const configWidth = await getConfig(denops, "storyteller_float_width", 60);
  const configHeight = await getConfig(denops, "storyteller_float_height", 20);
  const width = userWidth ?? configWidth;
  const maxHeight = userHeight ?? configHeight;

  // コンテンツを行に分割
  const lines = content.split("\n");

  // 幅に合わせて行を折り返し
  const wrappedLines = wrapLines(lines, width - 4); // パディング考慮

  // 高さを計算（最大値を超えない）
  const height = Math.min(wrappedLines.length + 2, maxHeight);

  // エディタのサイズを取得
  const [editorWidth, editorHeight] = await Promise.all([
    fn.winwidth(denops, 0) as Promise<number>,
    fn.winheight(denops, 0) as Promise<number>,
  ]);

  // 中央に配置
  const row = Math.floor((editorHeight - height) / 2);
  const col = Math.floor((editorWidth - width) / 2);

  // バッファを作成
  const bufnr = await denops.call("nvim_create_buf", false, true) as number;

  // バッファに内容を設定
  await denops.call("nvim_buf_set_lines", bufnr, 0, -1, false, wrappedLines);

  // バッファオプションを設定
  await denops.call("nvim_buf_set_option", bufnr, "buftype", "nofile");
  await denops.call("nvim_buf_set_option", bufnr, "bufhidden", "wipe");
  await denops.call("nvim_buf_set_option", bufnr, "modifiable", false);
  await denops.call("nvim_buf_set_option", bufnr, "filetype", "markdown");

  // ウィンドウを作成
  const winConfig = {
    relative: "editor",
    width: width,
    height: height,
    row: row,
    col: col,
    style: "minimal",
    border: border,
    title: ` ${title} `,
    title_pos: "center",
  };

  const winId = await denops.call("nvim_open_win", bufnr, true, winConfig) as number;

  // ウィンドウオプションを設定
  await denops.call("nvim_win_set_option", winId, "wrap", true);
  await denops.call("nvim_win_set_option", winId, "cursorline", false);

  // キーマッピングを設定
  await setupFloatWindowMappings(denops, bufnr);

  // メッセージをクリア
  await denops.cmd("echo ''");
}

/**
 * フローティングウィンドウ用のキーマッピングを設定
 */
async function setupFloatWindowMappings(
  denops: Denops,
  bufnr: number,
): Promise<void> {
  const mappingOpts = { noremap: true, silent: true, buffer: bufnr };

  // q または Esc で閉じる
  await denops.call(
    "nvim_buf_set_keymap",
    bufnr,
    "n",
    "q",
    ":close<CR>",
    mappingOpts,
  );
  await denops.call(
    "nvim_buf_set_keymap",
    bufnr,
    "n",
    "<Esc>",
    ":close<CR>",
    mappingOpts,
  );

  // y でクリップボードにコピー
  await denops.call(
    "nvim_buf_set_keymap",
    bufnr,
    "n",
    "y",
    ':let @+ = join(getline(1, "$"), "\\n") | echo "Copied to clipboard"<CR>',
    mappingOpts,
  );
}

/**
 * 設定値を取得
 */
async function getConfig<T>(
  denops: Denops,
  name: string,
  defaultValue: T,
): Promise<T> {
  try {
    const value = await denops.call("eval", `get(g:, '${name}', ${JSON.stringify(defaultValue)})`);
    return value as T;
  } catch {
    return defaultValue;
  }
}

/**
 * 行を指定幅で折り返し
 */
function wrapLines(lines: string[], width: number): string[] {
  const result: string[] = [];

  for (const line of lines) {
    if (line.length <= width) {
      result.push(line);
    } else {
      // 長い行を折り返し
      let remaining = line;
      while (remaining.length > 0) {
        if (remaining.length <= width) {
          result.push(remaining);
          break;
        }

        // スペースで区切れる場所を探す
        let breakPoint = remaining.lastIndexOf(" ", width);
        if (breakPoint <= 0) {
          breakPoint = width;
        }

        result.push(remaining.substring(0, breakPoint));
        remaining = remaining.substring(breakPoint).trimStart();
      }
    }
  }

  return result;
}

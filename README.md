# street-storyteller.vim

Neovim plugin for [street-storyteller](https://github.com/street-storyteller/street-storyteller) - a story creation support tool based on the SaC (StoryWriting as Code) concept.

## Features

- **Story Director**: Get AI-powered project analysis and recommendations
- **Story Improve**: Get improvement suggestions for selected text
- **Story Ask**: Ask any question with context-aware responses
- **Story Validate**: Check manuscript consistency with LSP

## Requirements

- Neovim 0.9+
- Deno 2.0+
- [denops.vim](https://github.com/vim-denops/denops.vim)
- [street-storyteller CLI](https://github.com/street-storyteller/street-storyteller)
- OpenRouter API key

## Installation

### lazy.nvim

```lua
{
  "street-storyteller/street-storyteller.vim",
  dependencies = { "vim-denops/denops.vim" },
  config = function()
    vim.g.storyteller_openrouter_key = vim.env.OPENROUTER_API_KEY
    vim.g.storyteller_model = "anthropic/claude-3.5-sonnet"
  end,
}
```

### vim-plug

```vim
Plug 'vim-denops/denops.vim'
Plug 'street-storyteller/street-storyteller.vim'
```

## Configuration

```lua
-- API configuration (required)
vim.g.storyteller_openrouter_key = vim.env.OPENROUTER_API_KEY
vim.g.storyteller_model = "anthropic/claude-3.5-sonnet"

-- Floating window settings
vim.g.storyteller_float_width = 60
vim.g.storyteller_float_height = 20
vim.g.storyteller_float_border = "rounded"

-- Response settings
vim.g.storyteller_concise_mode = true
vim.g.storyteller_max_response_chars = 300

-- Context settings
vim.g.storyteller_context_lines = 50

-- Disable default keymaps
vim.g.storyteller_no_default_keymaps = 0
```

## Commands

### AI-Powered Commands

| Command | Description |
|---------|-------------|
| `:StoryDirector` | Analyze project and get recommendations |
| `:StoryImprove` | Get improvement suggestions (visual or current line) |
| `:StoryAsk {question}` | Ask a question with context |
| `:StoryValidate` | Run consistency check on current file |
| `:StoryHealth` | Check plugin health status |

### File Reference Expansion Commands (v1.4)

| Command | Description |
|---------|-------------|
| `:StorytellerExpand` | Expand file reference at cursor |
| `:StorytellerCollapse` | Collapse expanded section at cursor |
| `:StorytellerExpandAll` | Expand all file references in buffer |
| `:StorytellerCollapseAll` | Collapse all and save to referenced files |

#### How File Reference Expansion Works

1. **Expand**: When cursor is on `{ file: "./desc.md" }`, expands inline with markers
2. **Edit**: Edit the content directly in the buffer (shown as comments)
3. **Save**: On `:StorytellerCollapse` or `:StorytellerCollapseAll`, saves to referenced file

```typescript
// Before expansion
const character = {
  description: { file: "./desc.md" },
  traits: ["優しい"],
};

// After :StorytellerExpand
const character = {
  description: { file: "./desc.md" },
// ─── 📄 ./desc.md (storyteller:expand) ─────────
// シンデレラは心優しい娘で、
// 継母と義姉たちに虐げられながらも...
// ─── 📄 end (storyteller:expand) ────────────────
  traits: ["優しい"],
};
```

## Default Key Mappings

Available in Markdown files (disable with `g:storyteller_no_default_keymaps = 1`):

| Key | Command | Description |
|-----|---------|-------------|
| `<Leader>sd` | `:StoryDirector` | Call director |
| `<Leader>si` | `:StoryImprove` | Improve text (normal/visual) |
| `<Leader>sa` | `:StoryAsk ` | Ask question (awaits input) |
| `<Leader>sv` | `:StoryValidate` | Validate current file |

Available in TypeScript files:

| Key | Command | Description |
|-----|---------|-------------|
| `<Leader>se` | `:StorytellerExpand` | Expand file reference at cursor |
| `<Leader>sc` | `:StorytellerCollapse` | Collapse expanded section |
| `<Leader>sE` | `:StorytellerExpandAll` | Expand all file references |
| `<Leader>sC` | `:StorytellerCollapseAll` | Collapse all and save |

## Floating Window Controls

| Key | Action |
|-----|--------|
| `q` / `<Esc>` | Close window |
| `y` | Copy content to clipboard |
| `j` / `k` | Scroll |

## Plug Mappings

Custom key mappings:

```lua
-- AI commands
vim.keymap.set("n", "<Leader>sd", "<Plug>(storyteller-director)")
vim.keymap.set("n", "<Leader>sv", "<Plug>(storyteller-validate)")
vim.keymap.set("v", "<Leader>si", "<Plug>(storyteller-improve)")
vim.keymap.set("n", "<Leader>si", "<Plug>(storyteller-improve)")
vim.keymap.set("n", "<Leader>sa", "<Plug>(storyteller-ask)")

-- File reference expansion (TypeScript files)
vim.keymap.set("n", "<Leader>se", "<Plug>(storyteller-expand)")
vim.keymap.set("n", "<Leader>sc", "<Plug>(storyteller-collapse)")
vim.keymap.set("n", "<Leader>sE", "<Plug>(storyteller-expand-all)")
vim.keymap.set("n", "<Leader>sC", "<Plug>(storyteller-collapse-all)")
```

## License

MIT

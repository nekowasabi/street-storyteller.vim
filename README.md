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

| Command | Description |
|---------|-------------|
| `:StoryDirector` | Analyze project and get recommendations |
| `:StoryImprove` | Get improvement suggestions (visual or current line) |
| `:StoryAsk {question}` | Ask a question with context |
| `:StoryValidate` | Run consistency check on current file |
| `:StoryHealth` | Check plugin health status |

## Default Key Mappings

Available in Markdown files (disable with `g:storyteller_no_default_keymaps = 1`):

| Key | Command | Description |
|-----|---------|-------------|
| `<Leader>sd` | `:StoryDirector` | Call director |
| `<Leader>si` | `:StoryImprove` | Improve text (normal/visual) |
| `<Leader>sa` | `:StoryAsk ` | Ask question (awaits input) |
| `<Leader>sv` | `:StoryValidate` | Validate current file |

## Floating Window Controls

| Key | Action |
|-----|--------|
| `q` / `<Esc>` | Close window |
| `y` | Copy content to clipboard |
| `j` / `k` | Scroll |

## Plug Mappings

Custom key mappings:

```lua
vim.keymap.set("n", "<Leader>sd", "<Plug>(storyteller-director)")
vim.keymap.set("n", "<Leader>sv", "<Plug>(storyteller-validate)")
vim.keymap.set("v", "<Leader>si", "<Plug>(storyteller-improve)")
vim.keymap.set("n", "<Leader>si", "<Plug>(storyteller-improve)")
vim.keymap.set("n", "<Leader>sa", "<Plug>(storyteller-ask)")
```

## License

MIT

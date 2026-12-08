# Chris Bases for Obsidian

Personal fork of [Enhanced Bases](https://github.com/vishwasupponi/enhanced-bases), adding searchable parent selection and hierarchy editing to its Notion-style Base view.

[![Latest Release](https://img.shields.io/github/v/release/chris-tng/enhanced-bases?color=3b82f6&label=Version)](https://github.com/chris-tng/enhanced-bases/releases/latest)
[![Obsidian](https://img.shields.io/badge/Obsidian-v1.10.2%2B-7C3AED.svg)](https://obsidian.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](LICENSE)

> [!NOTE]
> Parent changes update only the configured parent property. The plugin does not move note files or rewrite their bodies.

The plugin ID is `chris-bases`. Its view ID remains `notion-table`, so existing Base configurations keep working. Disable Enhanced Bases and GoodBases before enabling this fork: they register the same view type.

## Hierarchy editing

Use the row's action button or context menu to organize notes without opening frontmatter.

- **Move under…** searches notes by name and path, then sets the selected parent.
- **Drag a row handle onto another note** to make the dragged note its child. Valid targets highlight; self and descendant targets are blocked. Children remain attached to the moved note. Click the handle or focus it and press Enter to use the Parent picker instead, including on touch devices.
- **Make top-level** clears the configured parent property.
- **Add child** is available as a visible **+** beside each row's action menu, including notes without children. It uses the native Base creation flow, preserving its folder and filter-derived properties, then assigns the selected parent and expands its branch. The context-menu action remains available.
- **Undo parent change** restores earlier parent assignments in the current view session. Undoing Add child's parent assignment detaches the new note; it never deletes its contents.
- The Parent cell uses the same searchable note picker. Self-parenting and cyclic ancestry are rejected; folder paths distinguish notes with the same name.

For a visible Parent picker, show `note.parent` beside the title and set the view's **Parent property name** to `note.parent`. Add `parent` to **Properties to show as colored pills**. Use a single note link, for example `parent: "[[Concepts/Parent Note]]"`.

History is local to the open view and is not persisted or synced. Undo refuses to overwrite a later edit to the parent property.

Dragging changes only the parent relationship, not sibling order. Existing sorting continues to determine row positions; when sorting displays a flat list, the Parent column still shows the new relationship. Column-header dragging remains independent.

Nested rows use less vertical padding and smaller desktop controls to distinguish a branch from its parent. Touch controls retain their larger targets; longer wrapped content can still grow the row.

---

## ✨ Features

* **🌳 True Sub-Item Hierarchy Tree**  
  Expandable and collapsible parent-child nesting (`▶` / `▼`) with visual depth indentation, real-time child count badges, and automatic detection for `parent`, `parent item`, `subtask_of`, or `[[wikilinks]]`.

* **⇄ Drag-and-Drop Column Reordering**  
  Reorganize table columns on the fly with smooth drag-and-drop header interactions. Your custom column order automatically saves directly inside the base.

* **🎨 Custom Color Wheel & Vibrant Palettes**  
  Style your tags with official Notion shades, modern high-contrast soft pastels, or any custom hex color using the built-in HTML5 color wheel with 1-click white/black text contrast toggles.

* **↕ Smart Multi-State Column Sorting**  
  Cycle through Ascending (`▲`), Descending (`▼`), and Unsorted with a single click. The sorting engine intelligently handles numbers, dates, titles, and clean wikilink aliases.

* **🔍 Enhanced Select & Multi-Select Editor**  
  Search-and-create pill dropdown with multi-select support, quick tag deletion (`✕`), and automatic vault-wide note suggestions complete with folder location hints.

* **📅 Clean Date Formatting & Native Popover Picker**  
  Replaces raw ISO text with clean `DD-MM-YYYY HH:MM AM/PM` formats, paired with an interactive calendar popover featuring year/month navigation and 12-hour AM/PM selection.

* **📄 Hover "OPEN" Button & Notion Page Modal**  
  A sleek "OPEN" button reveals on row hover. Configure notes to open in a New Tab, Split Panel, or an in-place Notion page modal with live frontmatter & body editing.

* **📐 Resizable Layouts & Sticky Headers**  
  Drag column borders to set custom widths, keep headers pinned at the top while scrolling large databases, and toggle cell word-wrapping or vertical grid lines.

* **⚡ Inline Editing & `+ New` Note Row**  
  Direct double-click cell editing with Enter/Escape keyboard shortcuts, interactive checkboxes that write directly to frontmatter, and a quick-add `+ New` row at the table footer.

---

## Installation

Install this fork manually; it is not the upstream Community Plugins entry.

1. Download `main.js`, `manifest.json`, and `styles.css` from the [fork's releases](https://github.com/chris-tng/enhanced-bases/releases).
2. Copy them into `<vault>/.obsidian/plugins/chris-bases/`.
3. Disable **Enhanced Bases** and **GoodBases** in Community plugins.
4. Reload Obsidian and enable **Chris Bases**. Existing `notion-table` views remain unchanged.

The manifest permits desktop and mobile use. Sync the plugin files and enabled-plugin list if you want it available on another device.

---

## ⚡ Quick Start

1. **Activate the View**: Open any `.base` file (or note containing a Bases block), click the view switcher dropdown in the toolbar, and select **Notion-style table**.
2. **Organize Hierarchies**: Ensure your sub-items have a parent property (e.g., `parent: "[[Parent Note]]"` or `parent item: "[[Parent Note]]"`). They will automatically nest with expandable carets (`▶` / `▼`) and child count badges.
3. **Customize View Options**: Click the view options menu in the base toolbar to customize per-table settings:
   - **Parent property name**: Change the frontmatter field used for hierarchy nesting.
   - **Wrap all content & Vertical lines**: Toggle multiline text wrapping and grid lines.
   - **Open notes in**: Choose whether notes open in a **New tab**, **Side panel**, or the in-place **Page panel**.
   - **Pill properties & Pinned colors**: Select properties to display as colored pills and set custom color overrides.
4. **Interact & Edit**: Drag column headers to reorder, click headers to sort, and double-click cells or checkboxes to edit note frontmatter directly.

---

## 💡 Credits & Acknowledgements

This plugin is a heavily enhanced fork of the original [GoodBases](https://github.com/francescoumberto/GoodBases) plugin created by **Umberto Francesco Carolini**. 

Massive thanks to Umberto for providing the incredible foundational code for this project under the MIT License. If you are looking for the original base version, please check out his repository!

---

## 🛠️ Development

Install the existing dependencies, typecheck, then build the installable `main.js` bundle.

```bash
bun install --frozen-lockfile
bun src/lib/parent-relation-helpers.test.ts
bun run check
bun run build
```

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

Developed by [Vishwas Upponi](https://github.com/vishwasupponi).

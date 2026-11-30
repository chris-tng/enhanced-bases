import { App, FuzzyMatch, FuzzySuggestModal, TFile } from 'obsidian';

/** Keep full paths searchable and visible when note names repeat. */
export class ParentPicker extends FuzzySuggestModal<TFile> {
	constructor(
		app: App,
		private readonly files: TFile[],
		private readonly choose: (file: TFile) => void,
	) {
		super(app);
		this.setPlaceholder('Search for a parent note…');
	}

	getItems(): TFile[] {
		return this.files;
	}

	getItemText(file: TFile): string {
		return `${file.basename} ${file.path}`;
	}

	renderSuggestion(result: FuzzyMatch<TFile>, el: HTMLElement): void {
		el.createDiv({ text: result.item.basename });
		el.createDiv({ cls: 'ntn-parent-picker-path', text: result.item.path });
	}

	onChooseItem(file: TFile): void {
		this.choose(file);
	}
}

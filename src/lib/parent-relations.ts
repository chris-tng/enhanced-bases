import { App, getFrontMatterInfo, parseLinktext, parseYaml, TFile } from 'obsidian';
import { parentKey, parentLink, parentProperty, ParentProperty, propertyValue, PropertyValue, sameProperty } from './parent-relation-helpers';

type FileVersion = { file: TFile; path: string; mtime: number; size: number };
type UndoChange = {
	file: TFile;
	config: ParentProperty;
	key: string;
	before: PropertyValue;
	after: PropertyValue;
	previousParent: TFile | null;
};
type PendingMetadata = { version: FileVersion; frontmatter: Record<string, unknown> };

/** A view-local history; only the selected parent property is ever changed. */
export class ParentRelations {
	private history: UndoChange[] = [];
	private pending = new Map<TFile, PendingMetadata>();
	private busy = false;

	constructor(private app: App, private configuredProperty: () => unknown) {}

	get property(): string {
		return parentProperty(this.configuredProperty()).property;
	}

	get canUndo(): boolean {
		return !this.busy && this.history.length > 0;
	}

	parentOf(file: TFile): TFile | null {
		const config = parentProperty(this.configuredProperty());
		const cached: Record<string, unknown> = this.app.metadataCache.getFileCache(file)?.frontmatter || {};
		const pending = this.pending.get(file);
		if (pending) {
			const key = parentKey(pending.frontmatter, config);
			if (this.isCurrent(pending.version) && !sameProperty(propertyValue(cached, key), propertyValue(pending.frontmatter, key))) {
				return this.resolve(file, pending.frontmatter[key]);
			}
			this.pending.delete(file);
		}
		return this.resolve(file, cached[parentKey(cached, config)]);
	}

	candidates(file: TFile): TFile[] {
		const safe = new Map<string, boolean>([[file.path, false]]);
		const result: TFile[] = [];
		for (const candidate of this.app.vault.getMarkdownFiles()) {
			const chain: TFile[] = [];
			const seen = new Set<string>();
			let cursor: TFile | null = candidate;
			while (cursor && !safe.has(cursor.path) && !seen.has(cursor.path)) {
				chain.push(cursor);
				seen.add(cursor.path);
				cursor = this.parentOf(cursor);
			}
			const allowed = cursor === null || safe.get(cursor.path) === true;
			for (const member of chain) safe.set(member.path, allowed);
			if (allowed) result.push(candidate);
		}
		return result;
	}

	async setParent(file: TFile, parent: TFile | null): Promise<void> {
		await this.exclusive(async () => {
			const config = parentProperty(this.configuredProperty());
			this.assertFile(file);
			if (parent) this.assertFile(parent);
			if (parent === file) throw new Error('A note cannot be its own parent.');
			const frontmatter = await this.readFrontmatter(file);
			const key = parentKey(frontmatter, config);
			const before = propertyValue(frontmatter, key);
			const after = { present: true, value: parent ? `[[${parent.path}]]` : null };
			if (!parent && !before.present) return;
			if (parent && this.resolve(file, after.value) !== parent) {
				throw new Error(`Cannot create an unambiguous parent link to "${parent.path}".`);
			}
			const previousParent = this.resolve(file, frontmatter[key]);
			await this.change(file, config, key, frontmatter, before, after, parent);
			if (sameProperty(before, after)) return;
			this.history.push({ file, config, key, before, after, previousParent });
			if (this.history.length > 20) this.history.shift();
		});
	}

	async undo(): Promise<void> {
		await this.exclusive(async () => {
			const change = this.history[this.history.length - 1];
			if (!change) throw new Error('There is no parent change to undo.');
			const config = parentProperty(this.configuredProperty());
			if (config.property !== change.config.property || config.explicit !== change.config.explicit) {
				throw new Error('Restore the previous parent property setting before undoing this change.');
			}
			const frontmatter = await this.readFrontmatter(change.file);
			const restored = { ...frontmatter };
			this.assign(restored, change.key, change.before);
			if (this.resolve(change.file, restored[parentKey(restored, config)]) !== change.previousParent) {
				throw new Error('The previous parent link has changed or its note no longer exists; undo was not applied.');
			}
			await this.change(change.file, config, change.key, frontmatter, change.after, change.before, change.previousParent);
			this.history.pop();
		});
	}

	private resolve(file: TFile, value: unknown): TFile | null {
		const link = parentLink(value);
		if (link === null) return null;
		const path = parseLinktext(link).path;
		const target = this.app.metadataCache.getFirstLinkpathDest(path || file.path, file.path);
		return target && target.extension.toLowerCase() === 'md' && this.app.vault.getAbstractFileByPath(target.path) === target ? target : null;
	}

	private async change(file: TFile, config: ParentProperty, key: string, frontmatter: Record<string, unknown>, expected: PropertyValue, next: PropertyValue, target: TFile | null): Promise<void> {
		this.assertExpected(frontmatter, config, key, expected);
		const sourcePath = file.path;
		const updated = { ...frontmatter };
		this.assign(updated, key, next);
		const versions: FileVersion[] = [];
		const seen = new Set<string>([file.path]);
		let parent = this.resolve(file, updated[parentKey(updated, config)]);
		if (parent !== target) throw new Error('The selected parent link changed during the operation. Please try again.');
		while (parent) {
			if (seen.has(parent.path)) throw new Error('This parent assignment would create or inherit a parent cycle.');
			seen.add(parent.path);
			this.assertFile(parent);
			const version = this.version(parent);
			const data = await this.readFrontmatter(parent);
			if (!this.isCurrent(version)) throw new Error('An ancestor changed during the operation. Please try again.');
			versions.push(version);
			parent = this.resolve(parent, data[parentKey(data, config)]);
		}
		if (sameProperty(expected, next)) return;
		let written: Record<string, unknown> = updated;
		await this.app.fileManager.processFrontMatter(file, (current: Record<string, unknown>) => {
			this.assertFile(file);
			if (file.path !== sourcePath) throw new Error('The note was renamed during the operation. Please try again.');
			const currentConfig = parentProperty(this.configuredProperty());
			if (currentConfig.property !== config.property || currentConfig.explicit !== config.explicit) {
				throw new Error('The parent property setting changed during the operation. Please try again.');
			}
			this.assertExpected(current, config, key, expected);
			if (versions.some(version => !this.isCurrent(version))) throw new Error('An ancestor changed during the operation. Please try again.');
			const prospective = { ...current };
			this.assign(prospective, key, next);
			if (this.resolve(file, prospective[parentKey(prospective, config)]) !== target) {
				throw new Error('The selected parent link changed during the operation. Please try again.');
			}
			this.assign(current, key, next);
			written = { ...current };
		});
		this.pending.set(file, { version: this.version(file), frontmatter: written });
	}

	private assertExpected(frontmatter: Record<string, unknown>, config: ParentProperty, key: string, expected: PropertyValue): void {
		if (parentKey(frontmatter, config) !== key || !sameProperty(propertyValue(frontmatter, key), expected)) {
			throw new Error('The parent property was edited after this operation began; no change was applied.');
		}
	}

	private assign(frontmatter: Record<string, unknown>, key: string, value: PropertyValue): void {
		if (value.present) Object.defineProperty(frontmatter, key, { value: value.value, enumerable: true, writable: true, configurable: true });
		else delete frontmatter[key];
	}

	private async readFrontmatter(file: TFile): Promise<Record<string, unknown>> {
		this.assertFile(file);
		const info = getFrontMatterInfo(await this.app.vault.read(file));
		if (!info.exists) return {};
		const parsed: unknown = parseYaml(info.frontmatter);
		if (parsed === null || parsed === undefined) return {};
		if (typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(`The frontmatter in "${file.path}" must be a property mapping.`);
		return parsed as Record<string, unknown>;
	}

	private assertFile(file: TFile): void {
		if (file.extension.toLowerCase() !== 'md' || this.app.vault.getAbstractFileByPath(file.path) !== file) {
			throw new Error(`The Markdown note "${file.path}" no longer exists in this vault.`);
		}
	}

	private version(file: TFile): FileVersion {
		return { file, path: file.path, mtime: file.stat.mtime, size: file.stat.size };
	}

	private isCurrent(version: FileVersion): boolean {
		return version.file.path === version.path && this.app.vault.getAbstractFileByPath(version.path) === version.file && version.file.stat.mtime === version.mtime && version.file.stat.size === version.size;
	}

	private async exclusive(operation: () => Promise<void>): Promise<void> {
		if (this.busy) throw new Error('Another parent operation is still in progress.');
		this.busy = true;
		try {
			await operation();
		} finally {
			this.busy = false;
		}
	}
}

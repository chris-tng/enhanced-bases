export type ParentProperty = { property: string; explicit: boolean };
export type PropertyValue = { present: boolean; value: unknown };

export function parentProperty(configured: unknown): ParentProperty {
	if (configured === undefined || configured === null || configured === '') {
		return { property: 'parent item', explicit: false };
	}
	if (typeof configured !== 'string') throw new Error('Choose a note property for the parent relation.');
	const name = configured.trim();
	if (!name) return { property: 'parent item', explicit: false };
	const property = name.startsWith('note.') ? name.slice(5).trim() : name;
	if (!property || (!name.startsWith('note.') && name.includes('.')) || /^(file|formula|note)\./i.test(property) || /[\r\n\0]/.test(property)) {
		throw new Error('The parent relation must use a writable note property, not a file or formula property.');
	}
	return { property, explicit: true };
}

export function parentKey(frontmatter: Record<string, unknown>, config: ParentProperty): string {
	if (config.explicit || Object.prototype.hasOwnProperty.call(frontmatter, config.property)) return config.property;
	const keys = Object.keys(frontmatter);
	for (const alias of ['parentitem', 'parent', 'subtaskof', 'parenttask']) {
		const key = keys.find(key => key.toLowerCase().replace(/[\s_-]+/g, '') === alias);
		if (key !== undefined) return key;
	}
	return config.property;
}

/** Legacy list properties use their first nonempty item as the single parent. */
export function parentLink(value: unknown): string | null {
	if (Array.isArray(value)) value = value.find(item => typeof item === 'string' && item.trim());
	if (typeof value !== 'string' || !value.trim()) return null;
	const text = value.trim();
	if (text.startsWith('[[') && text.endsWith(']]')) return text.slice(2, -2).split('|')[0].trim();
	return text;
}

export function propertyValue(frontmatter: Record<string, unknown>, key: string): PropertyValue {
	return { present: Object.prototype.hasOwnProperty.call(frontmatter, key), value: frontmatter[key] };
}

export function sameProperty(a: PropertyValue, b: PropertyValue): boolean {
	return a.present === b.present && JSON.stringify(a.value) === JSON.stringify(b.value);
}

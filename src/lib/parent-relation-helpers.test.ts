// Run with: bun src/lib/parent-relation-helpers.test.ts
import { strict as assert } from 'node:assert';
import { parentKey, parentLink, parentProperty, propertyValue, sameProperty } from './parent-relation-helpers';

const configured = parentProperty('note.Parent');
assert.deepEqual(configured, { property: 'Parent', explicit: true });
assert.equal(parentKey({ parent: '[[Legacy]]' }, configured), 'Parent');
assert.equal(parentKey({ Parent: null, 'parent item': '[[Legacy]]' }, configured), 'Parent');
for (const invalid of ['file.name', 'formula.parent', 'other.parent', 'note.', 'note.file.name', true]) {
	assert.throws(() => parentProperty(invalid), /note property/);
}

const legacy = parentProperty(undefined);
for (const key of ['Parent_Item', 'PARENT ITEM', 'parent-item', 'Subtask Of', 'parent_task']) {
	assert.equal(parentKey({ [key]: '[[Parent]]' }, legacy), key);
}
const multiple = { 'parent item': null, Parent: '[[Old parent]]' };
assert.equal(parentKey(multiple, legacy), 'parent item');
assert.equal(parentLink(multiple[parentKey(multiple, legacy) as keyof typeof multiple]), null);

assert.equal(parentLink('[[Projects/One/Task.md#Details|Same title]]'), 'Projects/One/Task.md#Details');
assert.equal(parentLink('[[Projects/Two/Task.md|Same title]]'), 'Projects/Two/Task.md');
assert.notEqual(parentLink('[[One/Task]]'), parentLink('[[Two/Task]]'));
assert.equal(parentLink(['', '[[../Parent.md|Display name]]']), '../Parent.md');
assert.equal(parentLink(null), null);
assert.equal(parentLink({ path: 'not a YAML link' }), null);
assert.equal(sameProperty(propertyValue({}, 'Parent'), propertyValue({ Parent: null }, 'Parent')), false);
assert.equal(sameProperty(propertyValue({ Parent: ['[[A]]'] }, 'Parent'), propertyValue({ Parent: ['[[B]]'] }, 'Parent')), false);
assert.equal(sameProperty(propertyValue({ Parent: ['[[A]]'] }, 'Parent'), propertyValue({ Parent: ['[[A]]'], unrelated: 'changed' }, 'Parent')), true);
console.log('Parent relation helper checks passed.');

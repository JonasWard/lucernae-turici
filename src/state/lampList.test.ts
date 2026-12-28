import { getDefaultExplore } from '../explore/exploreLamp';
import { beforeEach, expect, test } from 'bun:test';
import { changeLamp, createDefaultLamp, getLamps, getLastExplore, openLink, redo, removeLamp, StoredLamp, storeLamp, undo } from './lampList';
import { getDefaultLamp, writeExploreLink, writeLink } from './lampSchema';

let items: Record<string, string> = {};
let maximumSize = Infinity;
globalThis.localStorage = {
  getItem: (key: string) => items[key] ?? null,
  setItem: (key: string, value: string) => {
    if (value.length > maximumSize) throw new Error('QuotaExceededError');
    items[key] = value;
  },
} as Storage;

beforeEach(() => {
  items = {};
  maximumSize = Infinity;
});

const change = (lamp: StoredLamp, storyCount: number, isSameStep = false) =>
  changeLamp(lamp, writeLink({ ...getDefaultLamp(), heights: { ...getDefaultLamp().heights, storyCount } }), isSameStep);
const createEdited = (time: number, ...counts: number[]) => ({ ...counts.reduce((lamp, count) => change(lamp, count), createDefaultLamp()), editedAt: time });

test('every lamp keeps its own history', () => {
  const [first, second] = [createEdited(1, 3, 4), createEdited(2, 8)];
  [first, second].forEach(storeLamp);
  expect(getLamps()).toEqual([second, first]);
  expect(undo(getLamps()[1]).present).toBe(first.past[1]);
  expect(redo(undo(first))).toMatchObject({ past: first.past, present: first.present, future: [] });
});

test('changes in the same step replace each other', () => {
  const lamp = change(change(createDefaultLamp(), 3), 4, true);
  expect(lamp.past).toHaveLength(1);
});

test('a link from the history opens that lamp at that step', () => {
  const lamp = createEdited(1, 3, 4, 5);
  storeLamp(lamp);
  const opened = openLink(lamp.past[2]);
  expect(opened).toMatchObject({ id: lamp.id, past: lamp.past.slice(0, 2), future: [lamp.present] });
  expect(redo(opened).present).toBe(lamp.present);
  expect(openLink(createEdited(1, 9).present).id).not.toBe(lamp.id);
  expect(openLink().id).toBe(lamp.id);
});

test('the history from before the list is taken over', () => {
  const { past, present } = createEdited(1, 3, 4);
  items = { undoStack: JSON.stringify(past), lastActive: present, redoStack: '[]' };
  expect(getLamps()).toMatchObject([{ past, present, future: [] }]);
  removeLamp(getLamps()[0].id);
});

test('a deleted lamp stays away', () => {
  const lamp = createEdited(1, 3);
  storeLamp(lamp);
  removeLamp(lamp.id);
  expect(getLamps()).toEqual([]);
});

test('only the last 30 lamps stay, and a full storage gives up pictures first', () => {
  for (let i = 0; i < 35; i++) storeLamp({ ...createEdited(i, 3 + (i % 9)), picture: 'x'.repeat(1000) });
  expect(getLamps().map(({ editedAt }) => editedAt)).toEqual([...Array(30)].map((_, i) => 34 - i));

  maximumSize = 8000;
  storeLamp(createEdited(100, 5));
  expect(getLamps().length).toBeGreaterThan(5);
  expect(getLamps()[0].editedAt).toBe(100);
  expect(getLamps().some(({ picture }) => picture)).toBe(false);

  maximumSize = 0;
  expect(() => storeLamp(createEdited(101, 5))).not.toThrow();
});

test('broken storage is ignored', () => {
  items = { lamps: '{"a":1' };
  expect(getLamps()).toEqual([]);
  items = { lamps: '[null,{"present":"nonsense"}]' };
  expect(getLamps()).toEqual([]);
});

test('the explorer goes back to where it was', () => {
  const explore = { ...getDefaultExplore(), lamp: { ...getDefaultExplore().lamp, position: 30 } };
  const lamp = change(changeLamp(createDefaultLamp(), writeExploreLink(explore), false), 4);
  expect(getLastExplore(lamp)).toEqual(explore);
  expect(getLastExplore({ ...lamp, past: [] })).toEqual(getDefaultExplore());
});

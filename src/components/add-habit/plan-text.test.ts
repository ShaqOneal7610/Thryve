import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CUES,
  ideaFor,
  ideasFor,
  savedPlan,
  tidyAction,
  tidyCue,
  withCue,
} from '@/components/add-habit/plan-text';
import { habitLibrary } from '@/data/habits';
import { actionOf, titleOf, type CueParts } from '@/data/sentence';
import type { Habit } from '@/types/habits';

const cueOf = (moment: string) => CUES.find((cue) => cue.moment === moment)!;
const inClass = cueOf('I sit down in class');
const lastClass = cueOf('my last class');
const wakeUp = cueOf('I wake up');
const dinner = cueOf('dinner');
const plugIn = cueOf('I plug in my phone');
const typed: CueParts = { lead: 'After', moment: 'my shift' };

const listed = (cue: CueParts) => ideasFor(cue).map((idea) => `${idea.action} (${idea.tiny})`);

describe('ideas for each moment', () => {
  it('has its own list and tiny versions', () => {
    assert.deepEqual(listed(inClass), [
      'take two pages of notes (Write one line)',
      'write down 3 key ideas (Write down one)',
      'write one question to ask (Note one confusing word)',
      'put my phone in my bag (Turn it face down)',
      'record the lesson, if allowed (Record the first 5 minutes)',
    ]);
    assert.deepEqual(listed(lastClass), [
      'review my notes (Reread one page)',
      "write down what's due (Write the next due date)",
      'work on one assignment (Read the instructions)',
      'walk outside (Step outside for one minute)',
    ]);
    assert.deepEqual(listed(wakeUp), [
      'drink some water (A few sips)',
      'make my bed (Pull up the blanket)',
      'stretch for 5 minutes (Touch my toes once)',
      'write down my top task (Write one word)',
    ]);
    assert.deepEqual(listed(dinner), [
      'study for 10 minutes (Open my notes)',
      'walk outside (Step outside for one minute)',
      'pack my bag for tomorrow (Pack one thing)',
      'wash my dishes (Rinse my plate)',
    ]);
    assert.deepEqual(listed(plugIn), [
      'leave my phone across the room (Turn it face down)',
      'read two pages (Read one sentence)',
      'breathe for 1 minute (3 slow breaths)',
      "set out tomorrow's clothes (Pick a shirt)",
    ]);
  });

  it('covers every moment on a chip', () => {
    for (const cue of CUES) assert.ok(ideasFor(cue).length > 0, cue.moment);
  });

  it('has none for a typed moment or before one is picked', () => {
    assert.deepEqual(ideasFor(typed), []);
    assert.deepEqual(ideasFor({ lead: 'After', moment: '' }), []);
  });

  it('knows a moment typed the same as its chip', () => {
    assert.equal(ideasFor(tidyCue({ lead: 'After', moment: 'after Dinner,' })), ideasFor(dinner));
  });

  it('keeps breathing linked to the library, and nothing else', () => {
    const links = CUES.flatMap(ideasFor).filter((idea) => idea.libraryId);
    assert.deepEqual(links.map((idea) => [idea.action, idea.libraryId]), [
      ['breathe for 1 minute', 'breathing'],
    ]);
    assert.ok(habitLibrary.some((habit) => habit.id === 'breathing'));
  });

  it('gives an idea one tiny version wherever it is listed', () => {
    for (const idea of CUES.flatMap(ideasFor)) assert.equal(ideaFor(idea.action)?.tiny, idea.tiny);
  });

  it('reads back the same after saving', () => {
    for (const { action } of CUES.flatMap(ideasFor)) {
      assert.equal(tidyAction(action), action);
      assert.equal(actionOf({ id: 'custom-1', title: titleOf(action), custom: true }), action);
    }
  });
});

describe('changing the moment', () => {
  const after = (action: string, cue: CueParts, tapped: boolean, editing = false) =>
    withCue({ cue: inClass, action, tapped }, cue, editing);

  it('clears a tapped idea that is not on the new list', () => {
    for (const cue of [dinner, typed])
      assert.deepEqual(after('take two pages of notes', cue, true), { cue, action: '', tapped: false });
  });
  it('keeps a tapped idea that is on the new list too', () => {
    for (const cue of [lastClass, dinner])
      assert.deepEqual(after('walk outside', cue, true), { cue, action: 'walk outside', tapped: true });
  });
  it('waits while the moment is empty', () => {
    const empty: CueParts = { lead: 'After', moment: '' };
    assert.equal(after('take two pages of notes', empty, true).action, 'take two pages of notes');
  });
  it('never clears typed text, even when it matches an idea', () => {
    for (const cue of [...CUES, typed])
      for (const action of ['call my grandma', 'take two pages of notes'])
        assert.deepEqual(after(action, cue, false), { cue, action, tapped: false });
  });
  it('never clears anything while editing', () => {
    for (const cue of [...CUES, typed])
      for (const tapped of [true, false])
        assert.equal(after('drink some water', cue, tapped, true).action, 'drink some water');
  });
});

describe('editing a habit', () => {
  it('starts from its saved words, also when they match an idea', () => {
    const habit = {
      id: 'custom-1',
      title: 'Walk outside',
      cue: 'After dinner',
      tinyAction: 'Stand on the porch',
      custom: true,
    } as Habit;
    assert.deepEqual(savedPlan(habit), {
      cue: { lead: 'After', moment: 'dinner' },
      action: 'walk outside',
      tiny: 'Stand on the porch',
    });
    assert.equal(savedPlan({ ...habit, tinyAction: undefined }).tiny, '');
  });
});

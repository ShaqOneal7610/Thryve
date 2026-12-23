import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { actionOf, doneWord, joinCue, pastAction, planLines, splitCue, titleOf } from '@/data/sentence';
import { dayPart, groupHabits, homeGreeting, homeLine, isAsleep } from '@/data/today';
import type { Habit } from '@/types/habits';

const custom = (title: string, cue?: string): Habit =>
  ({ id: `custom-${title}`, title, cue, detail: '', icon: 'star', custom: true }) as unknown as Habit;

describe('the line on Home', () => {
  const line = (done: number, total: number, hour = 9) => homeLine({ hour, done, total });
  it('counts what is done', () => {
    assert.equal(line(0, 4), 'Four small things today');
    assert.equal(line(1, 4), 'One down, three to go');
    assert.equal(line(2, 4), 'Two down, two to go');
    assert.equal(line(4, 4), 'All four done today');
    assert.equal(line(4, 4, 21), 'All four done. See you tomorrow.');
    assert.equal(line(1, 1, 21), 'All done. See you tomorrow.');
    assert.equal(line(2, 2), 'Both done today');
    assert.equal(line(2, 2, 21), 'Both done. See you tomorrow.');
    assert.equal(homeLine({ hour: 9, done: 1, total: 1, cameBack: true }), 'You came back. Done for today');
    assert.equal(homeLine({ hour: 9, done: 1, total: 4, goEasy: true }), 'One done today. Tiny versions count.');
    assert.equal(line(0, 0), 'Pick one small thing to start');
  });
  it('never nudges about the last one', () => {
    for (let total = 1; total <= 14; total++) {
      for (let done = 0; done <= total; done++) {
        for (const cameBack of [true, false]) {
          const text = homeLine({ hour: 9, done, total, cameBack });
          assert.doesNotMatch(text, /one to go|1 to go|one left|almost|more/i);
        }
      }
    }
    assert.equal(line(3, 4), 'Three done today');
    assert.equal(line(1, 2), 'One done today');
  });
  it('says pause, comeback and go easy in the same place', () => {
    assert.match(homeLine({ hour: 9, done: 0, total: 3, paused: true }), /paused/i);
    assert.equal(homeLine({ hour: 9, done: 1, total: 4, cameBack: true }), 'You came back. One done today');
    assert.match(homeLine({ hour: 9, done: 0, total: 3, goEasy: true }), /tiny/i);
  });
  it('greets by the hour and sleeps only when done at night', () => {
    assert.equal(homeGreeting({ hour: 9, done: 0, total: 1 }), 'Good morning');
    assert.equal(homeGreeting({ hour: 21, done: 1, total: 4 }), 'Good evening');
    assert.equal(homeGreeting({ hour: 21, done: 4, total: 4 }), 'Goodnight');
    assert.equal(isAsleep({ hour: 14, done: 4, total: 4 }), false);
    assert.equal(isAsleep({ hour: 23, done: 0, total: 0 }), false);
  });
});

describe('groups', () => {
  it('sorts cues into morning and later', () => {
    for (const cue of ['After I brush my teeth', 'When I sit down in class', 'After I wake up', 'After I make my bed'])
      assert.equal(dayPart(cue), 'morning', cue);
    for (const cue of ['After my last class', 'After I plug in my phone', 'When I get into bed', 'After I brush my teeth at night', undefined])
      assert.equal(dayPart(cue), 'later', String(cue));
  });
  it('uses one plain title when there is only one group', () => {
    assert.deepEqual(groupHabits([]), []);
    assert.equal(groupHabits([custom('Read', 'After dinner')])[0].title, 'Today');
    const both = groupHabits([custom('Read', 'After dinner'), custom('Stretch', 'After I wake up')]);
    assert.deepEqual(both.map((group) => group.title), ['Morning', 'Later']);
  });
});

describe('the sentence', () => {
  it('splits and joins cues without losing the first word', () => {
    for (const cue of ['After my last class', 'When I get into bed', 'Before I leave']) assert.equal(joinCue(splitCue(cue)), cue);
    assert.equal(joinCue({ lead: 'After', moment: 'When I get home' }), 'When I get home');
    assert.deepEqual(splitCue(undefined), { lead: 'After', moment: '' });
  });
  it('turns titles into actions and back', () => {
    assert.equal(actionOf(custom('Walk outside')), 'walk outside');
    assert.equal(titleOf('walk outside.'), 'Walk outside');
    assert.equal(titleOf('I will read'), 'Read');
    assert.equal(actionOf(custom('TikTok-free hour')), 'TikTok-free hour');
    assert.equal(actionOf({ id: 'walk', title: '10-minute walk' }, '10-minute walk'), 'take a 10-minute walk');
    assert.equal(actionOf({ id: 'walk', title: 'Walk the dog' }, '10-minute walk'), 'walk the dog');
  });
  it('writes the two lines on the habit page', () => {
    assert.deepEqual(planLines(custom('Stretch for 5 minutes', 'After I brush my teeth')), {
      cue: 'After I brush my teeth,',
      action: 'I stretch for 5 minutes.',
    });
    assert.equal(planLines(custom('Read')).cue, null);
    const says = (title: string) => planLines(custom(title)).action;
    assert.equal(says('Not use my phone in bed'), 'I will not use my phone in bed.');
    assert.equal(says('Be in bed by 11'), 'I will be in bed by 11.');
    assert.equal(says('Stretch!'), 'I stretch.');
    assert.equal(says('I’ll read'), 'I read.');
  });
  it('says what was done in plain past tense, or nothing', () => {
    const cases: [string, string | null][] = [
      ['Stretch for 5 minutes', 'stretched'], ['Read two pages', 'read'], ['Drink water', 'drank water'],
      ['Walk outside', 'walked outside'], ['Make my bed', 'made your bed'], ['Study', 'studied'],
      ['Jog', 'jogged'], ['Yoga', null], ['Do', null], ['Meditate for a minute', 'meditated'],
      ['Go to the gym', 'went to the gym'], ['Wear my retainer every night', 'wore your retainer every night'],
      ['Try to sleep by 11', null], ['Call someone I miss', 'called'], ['Think of three good things', 'thought of three good things'],
    ];
    for (const [title, past] of cases) assert.equal(pastAction(custom(title)), past, title);
    assert.equal(doneWord(custom('Read two pages')), 'Read');
    assert.equal(doneWord(custom('Yoga')), 'Done');
    assert.equal(doneWord(custom('Make my bed')), 'Done');
  });
});

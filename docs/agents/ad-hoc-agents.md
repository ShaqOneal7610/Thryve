# Ad-hoc agents for wide reviews

Thryve has six project agents in `.claude/agents/`. Each one is built to look at one change
through one lens (gentle rewards, claims, accessibility, code, UI, QA). When you need to
review **many files or several documents at once**, a set of parallel ad-hoc agents is
often faster and gives better results than one custom agent.

## When to use which

| Situation | Use |
| --- | --- |
| One feature or screen, one concern ("check the Comeback Hug against the rules") | The matching custom agent |
| A whole folder or the whole app, one concern ("grep every string for claims") | 3–5 ad-hoc agents, one per file group, same brief |
| Several docs to compare or summarise (research PDF, prompt, mock-ups, CLAUDE.md) | One ad-hoc agent per doc, then merge |
| A broad "where is X used" question | One `Explore` agent (read-only, returns the answer, not the files) |
| Tapping through the app on the emulator | `thryve-qa-tester` only. Never run two emulator agents at once |

Why ad-hoc agents work better for wide reviews:

- A custom agent reads every file in one context. On 40+ files it runs out of room and
  skims the end. Splitting by file group keeps each agent's context small and sharp.
- Parallel agents finish in the time of the slowest one, not the sum.
- Each brief can name the exact files and the exact output format, so merging is easy.

Keep the custom agents for the final, focused pass. Their prompts hold the Thryve rules
and checklists, so a short `thryve-gentle-rewards-reviewer` run on the files the ad-hoc
pass flagged is a good last step.

## How to split the work

Split by ownership so no two agents read the same file:

| Group | Files |
| --- | --- |
| Logic and data | `src/data/`, `src/types/`, `src/utils/`, `src/lib/` |
| State | `src/context/` |
| Home | `src/app/(tabs)/index.tsx`, `src/components/home/`, `src/components/habits/` |
| Grid and detail | `src/components/grid/`, `src/components/home/habit-calendar.tsx`, `src/app/habit/`, `src/app/day/` |
| Sheets and flows | `src/app/add-habit.tsx`, `src/components/add-habit/`, `src/app/check-in.tsx`, `src/components/check-in/`, `src/app/quiz.tsx`, `src/app/onboarding.tsx` |
| Settings and reminders | `src/app/(tabs)/settings.tsx`, `src/app/your-rules.tsx`, `src/app/hibernation.tsx`, `src/components/settings/`, `src/components/reminders/` |

For documents, give each agent one document and the same questions.

## Writing the brief

Every ad-hoc agent starts cold. Give it everything it needs in the prompt:

1. **Context in one or two lines:** "Thryve is an Expo calm-habits app. Read CLAUDE.md
   first; its Gentle rewards rules are hard rules."
2. **Exact scope:** the file list or folder, and "don't read outside it".
3. **One concern:** for example claims and banned words, or reduced motion. Don't mix
   them; run another set of agents for another concern.
4. **Read-only:** "Report only. Don't edit files." Editing agents in parallel will clash.
5. **Output format:** "One line per finding: `file:line | severity | problem | fix`.
   Write `none` if clean. Under 30 lines."

### Example: claims sweep across the app

Send these in one message so they run in parallel (one per group above):

```
Thryve is an Expo calm-habits app (not a medical product). Read CLAUDE.md, then review
only these files: src/app/check-in.tsx, src/components/check-in/, src/app/quiz.tsx,
src/data/quiz.ts, src/data/suggestions.ts.

Find any user-facing text that makes a health or medical claim, uses the words dopamine,
rewire, treat, cure, therapy or "reduces anxiety", promises results or timelines, says a
habit caused a mood change, or reads like a diagnosis or score.

Report only; don't edit. One line per finding: file:line | severity | current text |
safer rewrite. Write "none" if clean. Under 30 lines.
```

### Example: comparing the source docs

```
Read docs/gentle-rewards/phase-1-prompt.md and CLAUDE.md. List every Phase 1 feature
in the prompt and, for each one, the file in src/ that implements it (search with Grep)
or "missing". Flag any point where the prompt and CLAUDE.md disagree; CLAUDE.md wins.
Report only, as a table: feature | file | status | note. Under 40 lines.
```

Run a second agent on `docs/gentle-rewards/dopamine-research-and-feature-plan.pdf` with
the same table format, limited to the 12 Phase 1 features.

## Merging the results

- Put the findings in one list, drop duplicates and sort by severity.
- Check each finding against the code before fixing it: ad-hoc agents work on excerpts
  and sometimes misread.
- Fix the findings yourself, or hand each file group to one editing agent. Only one
  agent may edit a file.
- Re-run only the groups that had findings, then finish with the matching custom agent
  and `npx tsc --noEmit` plus `npx expo lint`.

## Don'ts

- Don't run more than about 6 agents at once; merging gets harder than the review.
- Don't let two agents use the emulator or start Metro.
- Don't ask an ad-hoc agent to "review everything". Give it files and one concern.
- Don't paste personal details (name, email) into agent briefs that use web tools.

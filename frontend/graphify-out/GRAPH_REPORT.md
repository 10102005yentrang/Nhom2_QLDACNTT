# Graph Report - frontend  (2026-12-16)

## Corpus Check
- 47 files · ~49,469 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 458 nodes · 1742 edges · 11 communities
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 28 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `24cd4acd`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App.jsx
- learn.jsx
- catalog.js
- learning.js
- package.json
- exercise-result.jsx
- components.jsx
- self-practice.jsx
- compilerOptions
- student-library.js
- frontend — Web App (React + TypeScript + Tailwind)

## God Nodes (most connected - your core abstractions)
1. `Button()` - 64 edges
2. `StatusBadge()` - 33 edges
3. `canAccess()` - 30 edges
4. `getUnitStatus()` - 29 edges
5. `ExerciseResult()` - 26 edges
6. `publishedActivities()` - 25 edges
7. `Unit()` - 24 edges
8. `ProgressBar()` - 23 edges
9. `ExerciseQuestionCard()` - 22 edges
10. `LessonDetail()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `Quy tắc` --references--> `isCorrect()`  [INFERRED]
  README.md → src/exercise-engine.js
- `Quy tắc` --references--> `gradeExercise()`  [INFERRED]
  README.md → src/exercise-engine.js
- `Header()` --calls--> `canAccess()`  [EXTRACTED]
  src/App.jsx → src/learning.js
- `Header()` --calls--> `getUnitStatus()`  [EXTRACTED]
  src/App.jsx → src/learning.js
- `Header()` --calls--> `useStudent()`  [EXTRACTED]
  src/App.jsx → src/store.jsx

## Import Cycles
- None detected.

## Communities (11 total, 0 thin omitted)

### Community 0 - "App.jsx"
Cohesion: 0.06
Nodes (74): App(), Header(), navigation, NavItem(), ProtectedWorkspace(), router, Shell(), Sidebar() (+66 more)

### Community 1 - "learn.jsx"
Cohesion: 0.09
Nodes (69): NotFound(), activityPath(), lessonKey(), AccessNotice(), ActivityStepMeter(), Button(), EmptyState(), LessonCard() (+61 more)

### Community 2 - "catalog.js"
Cohesion: 0.06
Nodes (47): reviewPath(), comprehensionFor(), topics, assetId(), collectMediaSources(), createCatalog(), defineBlock(), defineQuestions() (+39 more)

### Community 3 - "learning.js"
Cohesion: 0.12
Nodes (55): activityKey(), exerciseFor(), publishedActivities(), publishedLessons(), createDemoStudent(), createNewStudent(), sampleAnswers(), sampleReflection() (+47 more)

### Community 4 - "package.json"
Cohesion: 0.06
Nodes (43): dependencies, lucide-react@^1.93.0, react@^19.3.1, react-dom@^19.3.1, react-router@^8.5.4, devDependencies, jsdom@^31.3.0, tailwindcss@^4.3.5 (+35 more)

### Community 5 - "exercise-result.jsx"
Cohesion: 0.14
Nodes (32): ADR-0003, lucide-react, react, lessonPath(), AudioUnavailable(), ComprehensionMaterial(), FilePlayer(), initialMedia (+24 more)

### Community 6 - "components.jsx"
Cohesion: 0.19
Nodes (15): AudioPlayer(), comingSoonMessage, CoverDrawing(), LoadingState(), statuses, unitLockMessage, WordActions(), WordCard() (+7 more)

### Community 7 - "self-practice.jsx"
Cohesion: 0.22
Nodes (17): selfTaskProgress(), taskReady(), LanguageSupport(), PracticeDialogue(), practiceDraft(), PracticeMaterials(), PracticePrompts(), practiceReady() (+9 more)

### Community 8 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowJs, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+9 more)

### Community 9 - "student-library.js"
Cohesion: 0.35
Nodes (11): reviewActivityPath(), attemptSummary(), getLessonStatus(), lessonProgress(), resultActivity(), selfAttemptComplete(), filterGlossary(), getSubmittedAttempts() (+3 more)

### Community 10 - "frontend — Web App (React + TypeScript + Tailwind)"
Cohesion: 0.25
Nodes (7): Bảng route, Cài đặt và chạy, Cấu trúc hiện có, frontend — Web App (React + TypeScript + Tailwind), Phiên bản (VER-001), Quy tắc, Technology Stack

## Knowledge Gaps
- **1 isolated node(s):** `ADR-0003`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 89 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Button()` connect `learn.jsx` to `App.jsx`, `catalog.js`, `exercise-result.jsx`, `components.jsx`, `self-practice.jsx`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **What connects `ADR-0003` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.059244126659857 - nodes in this community are weakly interconnected._
- **Why does `react` connect `exercise-result.jsx` to `App.jsx`, `learn.jsx`, `catalog.js`, `learning.js`, `package.json`, `components.jsx`, `self-practice.jsx`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Should `learn.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0936431989063568 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `exercise-result.jsx` to `App.jsx`, `learn.jsx`, `catalog.js`, `package.json`, `components.jsx`, `self-practice.jsx`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Should `catalog.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
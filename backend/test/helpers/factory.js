// Tạo học liệu thử thẳng vào DB. Nội dung tự viết, không lấy SGK.
// Mọi chỗ riêng tư (nguồn, codec, bài mẫu, lời thoại...) đều mang chuỗi canh gác.
const { canary } = require('./expect');

const TRUE_FALSE = [{ id: 'TRUE', label: 'True' }, { id: 'FALSE', label: 'False' }];
const ABC = [{ id: 'A', label: 'Alpha' }, { id: 'B', label: 'Beta' }, { id: 'C', label: 'Gamma' }];

function createFactory(db) {
  let seq = 0;
  const next = () => (seq += 1);

  async function insert(table, row) {
    const entries = Object.entries(row).filter(([, value]) => value !== undefined);
    const values = entries.map(([key, value]) =>
      key.endsWith('_json') && value !== null ? JSON.stringify(value) : value
    );
    const result = await db.query(`INSERT INTO ?? (??) VALUES (${entries.map(() => '?').join(', ')})`, [
      table,
      entries.map(([key]) => key),
      ...values,
    ]);
    return result.insertId;
  }

  async function unit(overrides = {}) {
    const n = next();
    const row = {
      code: `T${n}`,
      volume: 1,
      unit_type: 'UNIT',
      number: 1,
      title: `[THỬ] Unit ${n}`,
      sort_order: n,
      is_published: true,
      ...overrides,
    };
    return { unit_id: await insert('unit', row), ...row };
  }

  async function lesson(parent, overrides = {}) {
    const n = next();
    const row = {
      unit_id: parent.unit_id,
      code: `${parent.code}-L${n}`,
      lesson_type: 'GS',
      title: `[THỬ] Lesson ${n}`,
      page_from: null,
      page_to: null,
      sort_order: n,
      ...overrides,
    };
    return { lesson_id: await insert('lesson', row), ...row };
  }

  async function media(overrides = {}) {
    const n = next();
    const row = {
      media_type: 'IMAGE',
      track_code: canary(`track${n}`),
      url: `https://media.example.test/${n}`,
      public_id: canary(`public${n}`),
      duration_sec: null,
      license_status: canary('license').slice(0, 32),
      ...overrides,
    };
    return { media_id: await insert('media_asset', row), ...row };
  }

  // Các khóa riêng tư cố ý đặt trong content_json để thử việc lọc.
  const privateContent = () => ({
    source_ref: { book: 'DEV_FIXTURE', page: canary('page') },
    verification_status: canary('verification'),
    checklist: [{ id: 'C01', label: canary('checklist') }],
    post_submit: { sample: canary('sample') },
    completion: { rule: canary('completion') },
    transcript: canary('transcript'),
    script: canary('script'),
    model: canary('model'),
    unknown_key: canary('unknown'),
  });

  // published/required mặc định true; truyền undefined để bỏ hẳn khóa.
  // content: ghi đè hoặc thêm khóa trong content_json (blocks, widget, media_refs...).
  // questions: danh sách mô tả từ choiceQuestion/textQuestion/... tạo luôn một lần.
  async function activity(parent, { questions = [], content = {}, ...options } = {}) {
    const n = next();
    const published = 'published' in options ? options.published : true;
    const required = 'required' in options ? options.required : true;
    const { published: _p, required: _r, ...columns } = options;
    const gradingMode = columns.grading_mode ?? 'AUTO';
    const row = {
      lesson_id: parent.lesson_id,
      code: `${parent.code}-A${n}`,
      sort_order: n,
      skill: 'READING',
      grading_mode: gradingMode,
      activity_type: { AUTO: 'MCQ', SELF: 'FREE_TEXT', NONE: 'READ_ONLY' }[gradingMode],
      instruction: `[THỬ] Hoạt động ${n}`,
      content_json: {
        ...privateContent(),
        media_refs: [],
        blocks: [{ type: 'TEXT', text: `Đoạn thử ${n}` }],
        ...content,
        published,
        required,
      },
      audio_id: null,
      max_score: gradingMode === 'AUTO' ? Math.max(1, questions.length) : null,
      ...columns,
    };
    const created = { activity_id: await insert('activity', row), ...row, questions: [] };
    for (const spec of questions) created.questions.push(await question(created, spec));
    return created;
  }

  async function question(parent, { answers = [], ...overrides } = {}) {
    const n = next();
    const row = {
      activity_id: parent.activity_id,
      code: `${parent.code}-Q${n}`,
      sort_order: n,
      prompt: `Câu thử ${n}`,
      options_json: null,
      points: 1,
      ...overrides,
    };
    const created = { question_id: await insert('question', row), ...row, answers: [] };
    for (const [index, spec] of answers.entries()) {
      const key = {
        question_id: created.question_id,
        match_rule: 'EXACT',
        is_primary: index === 0,
        source_ref: canary('answer-source'),
        ...(typeof spec === 'string' ? { accepted_value: spec } : spec),
      };
      created.answers.push({ answer_id: await insert('answer_key', key), ...key });
    }
    return created;
  }

  const privateOptions = () => ({
    source_ref: { book: 'DEV_FIXTURE', page: canary('question-page') },
    verification_status: canary('question-verification'),
    grading_codec: canary('codec'),
    answer: canary('answer'),
  });

  // Mô tả câu chọn một đáp án. format 'v0.1': options_json.choices; 'v2.2': options_json.input.
  function choiceQuestion(correct, { choices = ABC, format = 'v0.1', options = {}, ...overrides } = {}) {
    const list = choices.map((choice) => ({ ...choice, note: canary('choice-note') }));
    const shape = format === 'v0.1' ? { choices: list } : { input: { type: 'SINGLE_CHOICE', choices: list, hint: canary('hint') } };
    return { options_json: { ...privateOptions(), ...shape, ...options }, answers: [correct].flat(), ...overrides };
  }

  // Câu đúng/sai. withChoices=false: server phải tự tạo TRUE/FALSE (activity_type TRUE_FALSE).
  function trueFalseQuestion(correct, { withChoices = true, ...overrides } = {}) {
    if (withChoices) return choiceQuestion(correct, { choices: TRUE_FALSE, ...overrides });
    return { options_json: privateOptions(), answers: [correct], ...overrides };
  }

  // Mô tả câu điền chữ. accepted: một hoặc nhiều đáp án, đáp án đầu là đáp án chính.
  function textQuestion(accepted, { rule = 'NORMALIZED', format = 'v0.1', input = {}, options = {}, ...overrides } = {}) {
    const shape = format === 'v0.1' ? {} : { input: { type: 'TEXT', ...input } };
    return {
      options_json: { ...privateOptions(), ...shape, ...options },
      answers: [accepted].flat().map((value) => (typeof value === 'string' ? { accepted_value: value, match_rule: rule } : value)),
      ...overrides,
    };
  }

  // MULTI_CHOICE, MULTI_FIELD: chỉ có ở v2.2.
  function multiChoiceQuestion(accepted, { choices = ABC, ...overrides } = {}) {
    return {
      options_json: { ...privateOptions(), input: { type: 'MULTI_CHOICE', choices, min_selected: 1 } },
      answers: [JSON.stringify([...accepted].sort())],
      ...overrides,
    };
  }

  function multiFieldQuestion(accepted, overrides = {}) {
    const fields = Object.keys(accepted).sort().map((id) => ({ id, label: `Ô ${id}`, note: canary('field-note') }));
    return {
      options_json: { ...privateOptions(), input: { type: 'MULTI_FIELD', fields } },
      answers: [JSON.stringify(accepted)],
      ...overrides,
    };
  }

  // Một Unit có một Lesson và một hoạt động AUTO bắt buộc gồm questionCount câu chọn 'A'.
  async function simpleUnit(overrides = {}, { questionCount = 1 } = {}) {
    const created = await unit(overrides);
    const onlyLesson = await lesson(created);
    const questions = Array.from({ length: questionCount }, () => choiceQuestion('A'));
    const onlyActivity = await activity(onlyLesson, { questions });
    return { unit: created, lesson: onlyLesson, activity: onlyActivity };
  }

  // Chương trình nhỏ: Unit 1–3, Review 1, Unit 4 theo đúng thứ tự.
  // overrides: { U02: { is_published: false } }
  async function program(overrides = {}, options) {
    const plan = [
      { code: 'U01', number: 1 },
      { code: 'U02', number: 2 },
      { code: 'U03', number: 3 },
      { code: 'R1', number: 1, unit_type: 'REVIEW' },
      { code: 'U04', number: 4 },
    ];
    const created = {};
    for (const [index, item] of plan.entries()) {
      created[item.code] = await simpleUnit({ ...item, sort_order: index + 1, ...overrides[item.code] }, options);
    }
    return created;
  }

  // Ghi thẳng một lượt làm bài. answers: đáp án theo thứ tự câu; undefined/null là bỏ trống.
  // Lượt đã nộp có dòng attempt_answer cho mọi câu (Q16); nháp chỉ có câu đã trả lời,
  // riêng null tạo dòng given_value NULL (câu đã xóa trả lời).
  async function attempt(student, target, { answers = [], submitted = false, score = null, submitted_at, started_at } = {}) {
    const attemptId = await insert('attempt', {
      student_id: student.student_id,
      activity_id: target.activity_id,
      status: submitted ? 'SUBMITTED' : 'DRAFT',
      score,
      started_at,
      submitted_at: submitted ? submitted_at ?? new Date() : null,
    });
    for (const [index, item] of target.questions.entries()) {
      const value = answers[index];
      if (value === undefined && !submitted) continue;
      await insert('attempt_answer', {
        attempt_id: attemptId,
        question_id: item.question_id,
        given_value: value ?? null,
        is_correct: submitted ? item.answers.some((key) => key.accepted_value === value) : null,
      });
    }
    return attemptId;
  }

  // Hoàn thành một hoạt động theo đúng loại chấm. Điểm thấp vẫn là hoàn thành.
  function finish(student, target, score = 0) {
    if (target.grading_mode !== 'AUTO') return selfAssessment(student, target);
    return attempt(student, target, { answers: target.questions.map(() => 'B'), submitted: true, score });
  }

  // Dòng dữ liệu học sinh đặt thẳng vào DB (trạng thái Đợt 2 hoặc trạng thái khó tạo qua API).
  const selfAssessment = (student, target, overrides = {}) =>
    insert('self_assessment', {
      student_id: student.student_id,
      activity_id: target.activity_id,
      confirmed: true,
      status: 'DONE',
      ...overrides,
    });

  return {
    TRUE_FALSE, ABC, insert, unit, lesson, media, activity, question, choiceQuestion, trueFalseQuestion,
    textQuestion, multiChoiceQuestion, multiFieldQuestion, simpleUnit, program, selfAssessment,
    attempt, finish,
  };
}

module.exports = { createFactory };

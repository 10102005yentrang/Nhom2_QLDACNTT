import { questionType } from './exercise-engine.js'
import { sampleSound, soundQuestions, vocabularyQuestions } from './skills-content.js'

const gradingModes = { quiz: 'AUTO', self: 'SELF', learn: 'NONE' }
const skills = {
  dialogue: 'communication', vocabulary: 'vocabulary', pronunciation: 'pronunciation',
  grammar: 'grammar', audio: 'speaking', speak: 'speaking', write: 'writing',
  communication: 'communication', project: 'project', check: 'reflection',
  reading: 'reading', listening: 'listening', revision: 'language-review',
}

const assetId = src => `media:${src}`
function collectMediaSources(value, sources = new Set()) {
  if (typeof value === 'string' && /^\/(?:sample-audio|lessons|vocabulary)\//.test(value)) sources.add(value)
  else if (value && typeof value === 'object') Object.values(value).forEach(item => collectMediaSources(item, sources))
  return sources
}
export const mediaAssetIds = content => [...collectMediaSources(content)].map(assetId)

const defineQuestions = (questions, activityId, bank = 'q') => questions.map((question, index) => ({
  ...question,
  id: `${activityId}/${bank}-${index + 1}`,
  activityId,
  type: questionType(question),
}))

function defineBlock(block, activityId, index) {
  const bank = `study-${index + 1}`
  if (block.type === 'vocabulary') return { ...block, questions: defineQuestions(vocabularyQuestions(block.words), activityId, bank) }
  if (block.type === 'pronunciation' && block.sample) {
    const recordings = Object.fromEntries(block.sample.sounds.flatMap(sound => sound.words).map(word => [word, sampleSound(word)]))
    return { ...block, recordings, questions: block.showCheck === false ? [] : defineQuestions(soundQuestions(block.sample), activityId, bank) }
  }
  if (block.type === 'grammar') return { ...block, topics: block.topics.map((topic, i) => ({
    ...topic, questions: defineQuestions(topic.questions, activityId, `${bank}-${i + 1}`),
  })) }
  return block
}

export function defineSection(section, parentId, published) {
  const uid = `${parentId}/${section.id}`
  return {
    ...section, uid, parentId, published,
    activities: section.activities.map(activity => {
      const activityId = `${uid}/${activity.id}`
      const type = activity.type ?? activity.exercise?.material?.kind ?? activity.task ?? activity.blocks?.[0]?.type ??
        (activity.revision ? 'revision' : activity.kind)
      const learningSkill = activity.learningSkill ?? skills[type] ?? skills[section.id] ??
        ({ practice: 'grammar', communication: 'communication', 'looking-back': 'language-review' }[section.id]) ?? 'mixed'
      const meta = {
        id: activity.id, uid: activityId, sectionId: uid, title: activity.title, kind: activity.kind, type, learningSkill, published,
        gradingMode: gradingModes[activity.kind], required: activity.required ?? true,
      }
      if (!published) return { ...meta, instructions: 'Nội dung sắp có.', blocks: [], checklist: [], mediaAssetIds: [], content: null }

      const blocks = (activity.blocks ?? []).map((block, index) => defineBlock(block, activityId, index))
      const exercise = activity.exercise && { ...activity.exercise, questions: defineQuestions(activity.exercise.questions, activityId) }
      const items = activity.statements ?? activity.practice?.checklist ?? activity.project?.checklist ??
        (activity.kind === 'self' ? ['Em đã luyện thành tiếng theo mẫu.'] : [])
      const checklist = items.map((text, index) => ({ id: `${activityId}/item-${index + 1}`, text }))
      const canDoItems = activity.assessment?.map((item, index) => ({
        ...checklist[index], activityId, targetActivityId: `${parentId}/${item.lesson}/${item.activity}`, supportLabel: item.label,
      }))
      const instructions = exercise?.instructions ?? activity.practice?.instructions ?? activity.practice?.scenario ?? activity.description ??
        activity.project?.objective ?? blocks.find(block => block.type === 'prompt')?.text ??
        (activity.kind === 'self' && activity.task === 'check' ? 'Chọn mức tự đánh giá cho từng mục tiêu.' :
          activity.kind === 'self' ? 'Nghe mẫu và tự luyện thành tiếng trước khi xác nhận.' : 'Xem nội dung, luyện tập rồi xác nhận đã học xong.')
      const { extraQuestions, ...details } = activity
      const content = { blocks, material: exercise?.material, practice: activity.practice, project: activity.project, revision: activity.revision }
      return {
        ...details, ...meta, instructions, blocks, exercise, checklist, canDoItems,
        content, mediaAssetIds: mediaAssetIds([content, exercise?.questions]),
      }
    }),
  }
}

export function createCatalog(volumes, units, reviews) {
  const vocabulary = units.flatMap(unit => unit.words)
  const sections = [...units.flatMap(unit => unit.lessons), ...reviews.flatMap(review => review.sections)]
  const activities = sections.flatMap(section => section.activities)
  const questions = activities.flatMap(activity => [
    ...(activity.exercise?.questions ?? []),
    ...activity.blocks.flatMap(block => block.questions ?? block.topics?.flatMap(topic => topic.questions) ?? []),
  ])
  const mediaAssets = [...collectMediaSources([vocabulary, activities])].map(src => ({
    id: assetId(src), src, type: src.endsWith('.mp3') ? 'audio' : 'image',
  }))
  return {
    id: 'english6-mock', source: 'original-sample', schemaVersion: 1,
    volumes, units, reviews, sections, activities, vocabulary, questions, mediaAssets,
    answerKeys: questions.filter(question => question.gradable !== false).map(question => ({
      id: `${question.id}/key`, questionId: question.id, value: question.correct, explanation: question.explanation,
    })),
    canDoItems: activities.flatMap(activity => activity.canDoItems ?? []),
  }
}

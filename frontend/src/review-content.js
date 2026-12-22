import { grammarSamples } from './skills-content.js'
import { grammarBlank, wordMatching } from './unit-wrap-up.js'

export function reviewSections(units) {
  const sources = (lesson, activity) => units.map(unit => ({ unit: unit.id, lesson, activity }))
  const original = (unit, lesson, activity) => unit.lessons.find(item => item.id === lesson).activities.find(item => item.id === activity)
  const auto = (id, title, description, exercise, links) => ({ id, title, description, kind: 'quiz', learningSkill: id, exercise, links })
  const practice = (id, title, description, unit, lesson, activity) => ({
    ...original(unit, lesson, activity), id, title, description, links: sources(lesson, activity),
  })
  const [first, second, third] = units
  return [
    { id: 'language', title: 'Language', description: 'Từ vựng, phát âm và ngữ pháp', activities: [
      auto('vocabulary', 'Từ vựng', 'Nối từ và nghĩa theo ba chủ đề.', {
        instructions: 'Match each word to its meaning.',
        questions: units.map(unit => wordMatching(unit.words.slice(0, 3))),
      }, sources('a-closer-look-1', 'tu-vung')),
      { id: 'pronunciation', title: 'Phát âm', description: 'Nghe âm mẫu và đọc lại thành tiếng.', kind: 'learn',
        blocks: original(first, 'a-closer-look-1', 'phat-am').blocks.map(block => ({ ...block, showCheck: false })), links: sources('a-closer-look-1', 'phat-am') },
      auto('grammar', 'Ngữ pháp', 'Chọn và điền cấu trúc phù hợp trong câu.', {
        instructions: 'Complete each sentence with the correct form.',
        questions: units.flatMap(unit => grammarSamples[unit.id - 1].flatMap(topic => [topic.questions[0], grammarBlank(topic.questions[1])])),
      }, sources('practice', 'ngu-phap')),
    ] },
    { id: 'skills', title: 'Skills', description: 'Nghe, nói, đọc và viết', activities: [
      auto('listening', 'Nghe', 'Nghe đoạn mẫu và tìm chi tiết.', original(third, 'skills-2', 'nghe-hieu').exercise, sources('skills-2', 'nghe-hieu')),
      practice('speaking', 'Nói', 'Chuẩn bị ý và tự luyện nói theo gợi ý.', first, 'skills-1', 'noi-sau-khi-doc'),
      auto('reading', 'Đọc', 'Đọc đoạn văn và kiểm tra ý chính.', original(second, 'skills-1', 'doc-hieu').exercise, sources('skills-1', 'doc-hieu')),
      practice('writing', 'Viết', 'Viết một đoạn ngắn, xem bài mẫu và tự rà soát.', third, 'skills-2', 'viet-doan-ngan'),
    ] },
  ]
}

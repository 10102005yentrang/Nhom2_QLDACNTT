import { grammarSamples, pronunciationSamples } from './skills-content.js'
import { schoolExercise } from './exercise-content.js'
import { comprehensionFor } from './comprehension-content.js'
import { practiceFor } from './practice-content.js'
import { grammarBlank, wordMatching, wrapUpFor } from './unit-wrap-up.js'

const samples = [
  {
    objectives: ['Giới thiệu bản thân và hỏi về trường học.', 'Dùng thì hiện tại đơn để nói về thói quen.', 'Mô tả một ngày ở trường bằng câu ngắn.'],
    scene: 'Hai bạn học sinh làm quen trong lớp học mới',
    dialogue: ['Hi! I’m Nhi. Are you new here?', 'Yes, I’m An. Is this Room Six?', 'It is! You can sit next to me.', 'Thanks. Let’s walk to the playground after class.'],
    note: 'Use do with I, you, we and they. Use does with he, she and it.',
    writing: 'Write three or four sentences about a school morning. Use one time phrase, such as “at seven o’clock”.',
    can: ['I can name places and things at school.', 'I can talk about a school routine.', 'I can ask a classmate a simple question.'],
  },
  {
    objectives: ['Gọi tên các phòng và đồ vật trong nhà.', 'Dùng giới từ để nói đồ vật ở đâu.', 'Mô tả căn phòng bằng những câu ngắn.'],
    scene: 'Phòng khách với ghế sofa và một chú mèo ở dưới bàn',
    dialogue: ['Welcome to my house, Nga!', 'Your living room is lovely. Where is your cat?', 'Look under the small table.', 'Oh, I see it! It is next to my bag.'],
    note: 'Use there is with one thing and there are with two or more things.',
    writing: 'Describe your favourite room in three or four sentences. Say where two objects are.',
    can: ['I can name rooms and furniture.', 'I can give the location of an object.', 'I can describe a room.'],
  },
  {
    objectives: ['Dùng tính từ để mô tả bạn bè.', 'Nói về việc đang diễn ra với thì hiện tại tiếp diễn.', 'Giới thiệu một người bạn bằng câu đơn giản.'],
    scene: 'Ba bạn cùng nhau vẽ và chia sẻ bút màu',
    dialogue: ['Who is drawing the blue bird?', 'That’s Trang. She’s very creative.', 'Can I join your group?', 'Of course! Trang is making a card for our friend.'],
    note: 'Use now or right now to show that an action is happening at this moment.',
    writing: 'Write three or four sentences about a real or imaginary friend. Use two personality adjectives and one action happening now.',
    can: ['I can describe a friend’s personality.', 'I can talk about actions happening now.', 'I can write a short introduction to a friend.'],
  },
  {
    objectives: ['Gọi tên địa điểm trong khu phố.', 'Hỏi đường và chỉ đường bằng câu đơn giản.', 'So sánh hai địa điểm quen thuộc.'],
    scene: 'Một con phố nhỏ với tiệm bánh và hàng cây xanh',
    dialogue: ['Excuse me, is there a bakery near here?', 'Yes. Walk past the tree and turn left.', 'Is it next to the small park?', 'That’s right. It’s quieter there in the morning.'],
    note: 'Use than after a comparative adjective when you name the second place: “The park is quieter than the market.”',
    writing: 'Compare two places in a neighbourhood. Use quieter, busier or more crowded in two sentences.',
    can: ['I can name places in a neighbourhood.', 'I can give simple directions.', 'I can compare two places.'],
  },
  {
    objectives: ['Gọi tên đặc điểm của cảnh quan thiên nhiên.', 'Dùng must và mustn’t để nói về quy định.', 'Chuẩn bị một lời giới thiệu ngắn cho chuyến tham quan.'],
    scene: 'Thác nước, núi đá vôi và hồ xanh giữa thiên nhiên Việt Nam',
    dialogue: ['What can we see on this walk?', 'There is a waterfall near the end of the path.', 'Can we go into that cave?', 'Only with a guide. We must stay on the path.'],
    note: 'Use must or mustn’t before the base form: We must stay. We mustn’t leave.',
    writing: 'Write a short paragraph about what to pack for a nature walk. Add two rules: one with must and one with mustn’t.',
    can: ['I can name natural features.', 'I can explain simple rules with must and mustn’t.', 'I can prepare a short guide for a trip.'],
  },
  {
    objectives: ['Nói về các hoạt động quen thuộc vào dịp Tết.', 'Dùng should và shouldn’t để đưa ra lời khuyên.', 'Viết lời chúc hoặc tin nhắn ngắn về Tết.'],
    scene: 'Gia đình trang trí cành hoa mai và chuẩn bị bao lì xì',
    dialogue: ['Do you help decorate your house at Tet?', 'Yes, I put yellow flowers by the door.', 'What do you say when you visit relatives?', 'I say, “Happy New Year!” and wish them good health.'],
    note: 'Use should for a suggestion, not a strict rule: “You should greet your relatives.”',
    writing: 'Write a short Tet message to a friend. Include one activity you enjoy and a New Year wish.',
    can: ['I can describe a Tet activity.', 'I can give advice with should or shouldn’t.', 'I can write a short New Year message.'],
  },
]

const step = (id, title, kind, blocks = [], extra = {}) => ({ id, title, kind, blocks, required: true, ...extra })
export const readAloud = step('doc-theo', 'Nghe và đọc theo', 'self', [], { task: 'speak' })
export const quiz = step('luyen-tap', 'Luyện tập trắc nghiệm', 'quiz')
const block = (type, data = {}) => ({ type, ...data })

export function createUnitContent(unit) {
  const sample = samples[unit.id - 1]
  const illustration = { src: `/lessons/unit-${unit.id}.webp`, alt: sample.scene }
  const comprehension = comprehensionFor(unit.id, illustration)
  const practice = practiceFor(unit, sample)
  const wrapUp = wrapUpFor(unit, sample.can)
  const grammar = grammarSamples[unit.id - 1]
  const comprehensionStep = (id, title, skill) => step(id, title, 'quiz', [], { exercise: comprehension[skill], acceptLegacyConfirmation: true })
  const selfPractice = (id, title, task, guide) => step(id, title, 'self', [], { task, practice: guide })
  const sections = [
    ['vocabulary', 'Getting Started', 'Nghe · Từ vựng', 'Hiểu ý chính của hội thoại và nhận ra từ mới.', [
      step('hoi-thoai', 'Khám phá hội thoại', 'learn', [block('dialogue', { lines: sample.dialogue, illustration })]),
      { ...readAloud, blocks: [block('audio', { text: unit.words[0].example, showText: true })] },
      quiz,
    ]],
    ['a-closer-look-1', 'A Closer Look 1', 'Từ vựng · Phát âm', 'Nhận biết nghĩa của từ mới và luyện phát âm rõ ràng.', [
      step('tu-vung', 'Từ vựng theo chủ đề', 'learn', [block('vocabulary', { words: unit.words })]),
      step('phat-am', 'Nghe và luyện phát âm', 'learn', [block('pronunciation', { words: unit.words, sample: pronunciationSamples[unit.id - 1] })]),
      ...(unit.id === 1 ? [step('luyen-tap-tong-hop', 'Luyện tập tổng hợp', 'quiz', [], { required: false, exercise: schoolExercise })] : []),
    ]],
    ['practice', 'A Closer Look 2', 'Ngữ pháp', 'Nhận biết cấu trúc ngữ pháp và dùng trong câu đơn giản.', [
      step('ngu-phap', 'Khám phá ngữ pháp', 'learn', [block('grammar', { topics: grammar })]),
      { ...readAloud, blocks: [block('audio', { text: unit.words[2].example, showText: true })] },
      quiz,
    ]],
    ['communication', 'Communication', 'Giao tiếp · Nói', 'Dùng câu hỏi và câu trả lời ngắn trong tình huống quen thuộc.', [
      step('mau-giao-tiep', 'Hội thoại Everyday English', 'learn', [block('dialogue', { lines: sample.dialogue, illustration }), block('note', { text: 'Pause after each line and say the next line yourself. Then switch roles.' })]),
      selfPractice('noi-theo-cap', 'Luyện giao tiếp cá nhân', 'communication', practice.communication),
      step('mau-cau-co-dap-an', 'Kiểm tra mẫu câu', 'quiz', [], { required: false, exercise: practice.expressionQuiz }),
    ]],
    ['skills-1', 'Skills 1', 'Đọc · Nói', 'Tìm ý chính trong đoạn đọc và nói về chủ đề bằng câu ngắn.', [
      comprehensionStep('doc-hieu', 'Đọc và tìm ý chính', 'reading'),
      selfPractice('noi-sau-khi-doc', 'Luyện nói cá nhân', 'speak', practice.speaking),
    ]],
    ['skills-2', 'Skills 2', 'Nghe · Viết', 'Nghe để tìm chi tiết, sau đó viết một đoạn ngắn.', [
      comprehensionStep('nghe-hieu', 'Nghe để tìm thông tin', 'listening'),
      selfPractice('viet-doan-ngan', 'Viết đoạn ngắn', 'write', practice.writing),
    ]],
    ['looking-back', 'Looking Back', 'Ôn tập', 'Ôn lại từ vựng và ngữ pháp đã học trong Unit.', [
      step('ghi-nho', 'Ôn từ vựng và ngữ pháp', 'learn', [], { revision: { grammar } }),
      { ...quiz, title: 'Luyện tập tổng hợp', extraQuestions: [wordMatching(unit.words.slice(0, 3)),
        ...grammar.filter(topic => topic.questions.length).map(topic => grammarBlank(topic.questions.at(-1)))] },
    ]],
    ['project', 'Project and Now I can', 'Dự án · Tự đánh giá', 'Vận dụng kiến thức vào dự án nhỏ và tự đánh giá kỹ năng.', [
      step('du-an', 'Project', 'self', [], { task: 'project', project: wrapUp.project }),
      step('tu-danh-gia', 'Now I can', 'self', [], { task: 'check', statements: sample.can, assessment: wrapUp.assessment }),
    ]],
  ]
  return {
    objectives: sample.objectives,
    illustration,
    lessons: sections.map(([id, title, skill, objective, activities]) => ({ id, title, skill, objectives: [objective], activities })),
  }
}

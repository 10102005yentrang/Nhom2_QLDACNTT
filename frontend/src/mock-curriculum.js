import { createUnitContent } from './lesson-content.js'
import { reviewSections } from './review-content.js'
import { wordMedia } from './skills-content.js'
import { createCatalog, defineSection, mediaAssetIds } from './curriculum-model.js'

export const sampleCurriculumNotice = 'Các bài và đáp án mẫu được tự biên soạn theo chủ đề Global Success 6, không phải nội dung hoặc đáp án chính thức của sách giáo khoa.'

const entries = [
  ['My New School', 'Trường học mới của em', 'school', 'blue', [
    ['classroom', '/ˈklɑːs.ruːm/', 'phòng học', 'Our classroom is on the first floor.'],
    ['uniform', '/ˈjuː.nɪ.fɔːm/', 'đồng phục', 'I wear my school uniform on Mondays.'],
    ['school bag', '/ˈskuːl bæɡ/', 'cặp sách', 'My school bag is blue.'],
    ['playground', '/ˈpleɪ.ɡraʊnd/', 'sân chơi', 'We play in the playground after class.'],
  ], 'Present simple', 'We use the present simple for habits and routines.', ['Mai ___ English every day.', ['study', 'studies', 'is studying'], 1, 'With “she”, add -s or -es to the verb.']],
  ['My House', 'Ngôi nhà của em', 'house', 'mint', [
    ['living room', '/ˈlɪv.ɪŋ ruːm/', 'phòng khách', 'There is a sofa in the living room.'],
    ['kitchen', '/ˈkɪtʃ.ən/', 'nhà bếp', 'We eat breakfast in the kitchen.'],
    ['bedroom', '/ˈbed.ruːm/', 'phòng ngủ', 'My bedroom has two windows.'],
    ['cupboard', '/ˈkʌb.əd/', 'tủ đựng đồ', 'The plates are in the cupboard.'],
  ], 'Prepositions of place', 'Use in, on, under and next to to say where something is.', ['The cat is ___ the table. It is on the floor.', ['in', 'on', 'under'], 2, '“Under” means below something.']],
  ['My Friends', 'Những người bạn của em', 'friends', 'violet', [
    ['friendly', '/ˈfrend.li/', 'thân thiện', 'My new classmate is very friendly.'],
    ['kind', '/kaɪnd/', 'tốt bụng', 'Lan is kind to everyone.'],
    ['creative', '/kriˈeɪ.tɪv/', 'sáng tạo', 'My best friend is creative.'],
    ['shy', '/ʃaɪ/', 'nhút nhát', 'Minh is a little shy.'],
  ], 'Present continuous', 'Use am, is or are + verb-ing for actions happening now.', ['My friends ___ football right now.', ['plays', 'are playing', 'is playing'], 1, 'Use “are” with a plural subject.']],
  ['My Neighbourhood', 'Khu phố của em', 'map', 'blue', [
    ['bakery', '/ˈbeɪ.kər.i/', 'tiệm bánh', 'The bakery sells fresh bread.'],
    ['square', '/skweər/', 'quảng trường', 'Let’s meet in the town square.'],
    ['quiet', '/ˈkwaɪ.ət/', 'yên tĩnh', 'My street is quiet at night.'],
    ['crowded', '/ˈkraʊ.dɪd/', 'đông đúc', 'The market is crowded on Sundays.'],
  ], 'Comparative adjectives', 'Use -er or more to compare two things.', ['This street is ___ than my street.', ['quiet', 'quieter', 'quietest'], 1, 'Add -er to “quiet” to compare two streets.']],
  ['Natural Wonders of Viet Nam', 'Kỳ quan thiên nhiên Việt Nam', 'mountain', 'mint', [
    ['waterfall', '/ˈwɔː.tə.fɔːl/', 'thác nước', 'The waterfall is beautiful.'],
    ['island', '/ˈaɪ.lənd/', 'hòn đảo', 'We visit an island in Ha Long Bay.'],
    ['cave', '/keɪv/', 'hang động', 'The cave is dark and cool.'],
    ['backpack', '/ˈbæk.pæk/', 'ba lô', 'Put some water in your backpack.'],
  ], 'Must and mustn’t', 'Use must for rules and mustn’t for things that are not allowed.', ['You ___ drop litter in the national park.', ['must', 'mustn’t', 'are'], 1, 'Use “mustn’t” when something is not allowed.']],
  ['Our Tet Holiday', 'Ngày Tết của chúng em', 'flower', 'peach', [
    ['lucky money', '/ˈlʌk.i ˌmʌn.i/', 'tiền lì xì', 'Children get lucky money at Tet.'],
    ['decorate', '/ˈdek.ə.reɪt/', 'trang trí', 'We decorate our house with flowers.'],
    ['relatives', '/ˈrel.ə.tɪvz/', 'họ hàng', 'We visit our relatives at Tet.'],
    ['fireworks', '/ˈfaɪə.wɜːks/', 'pháo hoa', 'They watch fireworks at midnight.'],
  ], 'Should and shouldn’t', 'Use should and shouldn’t to give advice.', ['You ___ say kind words to your family at Tet.', ['should', 'shouldn’t', 'are'], 0, 'Use “should” to recommend a good action.']],
  ['Television', 'Truyền hình', 'tv', 'violet'],
  ['Sports and Games', 'Thể thao và trò chơi', 'trophy', 'peach'],
  ['Cities of the World', 'Các thành phố trên thế giới', 'city', 'blue'],
  ['Our Houses in the Future', 'Ngôi nhà tương lai', 'future', 'violet'],
  ['Our Greener World', 'Thế giới xanh hơn', 'leaf', 'mint'],
  ['Robots', 'Rô-bốt', 'bot', 'blue'],
]

export const volumes = [
  { id: 1, published: true, groups: [
    { title: 'Trường học, nhà ở và bạn bè', unitIds: [1, 2, 3], reviewId: 1 },
    { title: 'Khu phố, thiên nhiên và ngày Tết', unitIds: [4, 5, 6], reviewId: 2 },
  ] },
  { id: 2, published: false, groups: [
    { title: 'Truyền hình, thể thao và thành phố', unitIds: [7, 8, 9], reviewId: 3 },
    { title: 'Tương lai, môi trường và rô-bốt', unitIds: [10, 11, 12], reviewId: 4 },
  ] },
]

export const units = []
for (const [index, [title, translation, art, color, words, grammar, rule, sentence]] of entries.entries()) {
  const id = index + 1
  const volume = volumes.find(item => item.groups.some(group => group.unitIds.includes(id)))
  const unit = { id, volume, published: volume.published, title, translation, art, color, words: [] }
  if (unit.published) {
    unit.words = words.map(([word, phonetic, meaning, example], i) => {
      const media = wordMedia(id, i)
      return { id: `${id}-${i + 1}`, unit: id, word, phonetic, meaning, example, ...media, mediaAssetIds: mediaAssetIds(media) }
    })
    const { lessons, ...content } = createUnitContent(unit)
    units.push({ ...unit, grammar, rule, ...content, lessons: lessons.map(lesson => defineSection({
      ...lesson, activities: lesson.activities.map(activity => {
        if (activity.kind !== 'quiz' || activity.exercise) return activity
        const questions = questionsFor({ ...unit, sentence }, lesson.id)
        return {
          ...activity,
          ...(activity.extraQuestions && { legacyQuestionCount: questions.length }),
          exercise: {
            instructions: 'Choose the best answer for each question. You can change your answers before you submit.',
            questions: [...questions, ...(activity.extraQuestions ?? [])],
          },
        }
      }),
    }, String(id), true)) })
  } else {
    units.push({ ...unit, objectives: [], lessons: units[0].lessons.map(({ id: lessonId, title, skill, activities }) =>
      defineSection({ id: lessonId, title, skill, objectives: [], activities: activities.filter(activity => activity.id !== 'luyen-tap-tong-hop') }, String(id), false)) })
  }
}

export const reviews = []
for (const volume of volumes) for (const group of volume.groups) {
  const id = group.reviewId
  const sections = volume.published ? reviewSections(group.unitIds.map(unitId => units[unitId - 1])) : reviews[0].sections.map(
    ({ id: sectionId, title, description, activities }) => ({ id: sectionId, title, description, activities }),
  )
  reviews.push({
    id, title: `Review ${id}`, volume, published: volume.published, unitIds: group.unitIds, prerequisites: group.unitIds,
    sections: sections.map(section => defineSection(section, `review/${id}`, volume.published)),
  })
}

export const mockCurriculum = createCatalog(volumes, units, reviews)
export const allWords = mockCurriculum.vocabulary
export const publishedUnits = units.filter(unit => unit.published)
export const totalLessons = publishedUnits.reduce((total, unit) => total + unit.lessons.filter(lesson => lesson.published).length, 0)

function questionsFor(unit, lesson) {
  const words = unit.words
  if (lesson === 'vocabulary') {
    return [
      { prompt: `Which word means “${words[0].meaning}”?`, options: [words[1].word, words[0].word, words[2].word], correct: 1, explanation: words[0].example },
      { prompt: words[2].example.replace(words[2].word, '___'), options: [words[2].word, words[3].word, words[0].word], correct: 0, explanation: words[2].example },
      { prompt: 'Listen and choose the word you hear.', audio: words[3].word, audioSrc: words[3].audioSrc, options: [words[1].word, words[2].word, words[3].word], correct: 2, explanation: words[3].example },
    ]
  }
  const [prompt, options, correct, explanation] = unit.sentence
  if (lesson === 'looking-back') return [
    { prompt: words[0].example.replace(words[0].word, '___'), options: [words[1].word, words[0].word, words[3].word], correct: 1, explanation: words[0].example },
    { prompt, options, correct, explanation },
    { prompt: `Which word means “${words[2].meaning}”?`, options: [words[3].word, words[2].word, words[0].word], correct: 1, explanation: words[2].example },
  ]
  return [
    { prompt, options, correct, explanation },
    { prompt: `Which word means “${words[1].meaning}”?`, options: [words[3].word, words[0].word, words[1].word], correct: 2, explanation: words[1].example },
    { prompt: words[3].example.replace(words[3].word, '___'), options: [words[2].word, words[3].word, words[1].word], correct: 1, explanation: words[3].example },
  ]
}

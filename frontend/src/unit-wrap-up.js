const projects = [
  ['A mini school guide', 'Dùng từ chỉ địa điểm và câu đơn giản để giúp một bạn mới làm quen với trường.',
    ['Gấp một tờ giấy làm ba phần, mỗi phần dành cho một địa điểm.', 'Vẽ và ghi tên từng nơi bằng tiếng Anh.', 'Viết một câu hữu ích cho mỗi nơi, rồi đọc lại như đang giới thiệu cho bạn mới.'],
    [['book', 'Library'], ['ball', 'Playground'], ['board', 'Classroom']], 'You can read here.'],
  ['My ideal room', 'Dùng từ chỉ đồ vật và giới từ để mô tả vị trí trong căn phòng em tưởng tượng.',
    ['Vẽ sơ đồ căn phòng nhìn từ trên xuống.', 'Đặt và ghi tên ba đồ vật ở những vị trí khác nhau.', 'Viết hai câu có giới từ chỉ vị trí, rồi đối chiếu với sơ đồ.'],
    [['lamp', 'Lamp'], ['bed', 'Bed'], ['board', 'Desk']], 'The desk is next to the bed.'],
  ['A classmate card', 'Viết lời giới thiệu tích cực về một người bạn tưởng tượng.',
    ['Đặt tên cho nhân vật và phác một hình chân dung đơn giản.', 'Chọn hai tính từ và một hành động để miêu tả người bạn.', 'Viết ba thông tin bằng tiếng Anh và đọc lại để kiểm tra câu.'],
    [['friend', 'Mia'], ['spark', 'Creative'], ['pen', 'Drawing']], 'Mia is drawing a birthday card.'],
  ['A map of my neighbourhood', 'Dùng từ chỉ địa điểm và câu chỉ đường để hướng dẫn một người đến đúng nơi.',
    ['Vẽ hai con phố và đánh dấu ba địa điểm trên bản đồ.', 'Ghi tên từng địa điểm bằng tiếng Anh và vẽ mũi tên chỉ đường.', 'Viết hai câu chỉ đường rồi dùng ngón tay đi theo tuyến đường để kiểm tra.'],
    [['shop', 'Bakery'], ['tree', 'Park'], ['arrow', 'Turn left']], 'Walk past the park and turn left.'],
  ['A waterfall visitor card', 'Dùng must và mustn’t để viết quy định cho khách tham quan.',
    ['Vẽ một thác nước tưởng tượng và đặt tên cho nơi đó.', 'Ghi một thứ có thể nhìn thấy và một thứ cần mang theo.', 'Viết một quy định với must và một quy định với mustn’t.'],
    [['mountain', 'Waterfall'], ['bag', 'Water bottle'], ['shield', 'Stay on the path']], 'You mustn’t leave rubbish.'],
  ['A Tet postcard', 'Chia sẻ một hoạt động ngày Tết và viết lời chúc cho người thân hoặc bạn bè.',
    ['Gấp hoặc cắt giấy thành tấm bưu thiếp và vẽ một hình ảnh ngày Tết.', 'Viết một câu kể về hoạt động ngày Tết em thích.', 'Thêm một lời chúc bằng tiếng Anh và ký tên vào bưu thiếp.'],
    [['flower', 'Yellow flowers'], ['gift', 'Lucky money'], ['spark', 'Good health']], 'Happy New Year!'],
]

const objectiveLessons = [
  [['a-closer-look-1', 'tu-vung', 'Ôn từ vựng trường học'], ['practice', 'ngu-phap', 'Ôn thì hiện tại đơn'], ['communication', 'noi-theo-cap', 'Luyện hỏi bạn cùng lớp']],
  [['a-closer-look-1', 'tu-vung', 'Ôn từ vựng về nhà ở'], ['practice', 'ngu-phap', 'Ôn giới từ chỉ vị trí'], ['skills-1', 'noi-sau-khi-doc', 'Luyện mô tả căn phòng']],
  [['a-closer-look-1', 'tu-vung', 'Ôn tính từ miêu tả bạn bè'], ['practice', 'ngu-phap', 'Ôn thì hiện tại tiếp diễn'], ['skills-2', 'viet-doan-ngan', 'Luyện viết lời giới thiệu']],
  [['a-closer-look-1', 'tu-vung', 'Ôn từ chỉ địa điểm'], ['communication', 'noi-theo-cap', 'Luyện hỏi và chỉ đường'], ['practice', 'ngu-phap', 'Ôn so sánh hơn']],
  [['a-closer-look-1', 'tu-vung', 'Ôn từ vựng thiên nhiên'], ['practice', 'ngu-phap', 'Ôn must và mustn’t'], ['skills-1', 'noi-sau-khi-doc', 'Luyện giới thiệu chuyến đi']],
  [['skills-1', 'noi-sau-khi-doc', 'Luyện nói về ngày Tết'], ['practice', 'ngu-phap', 'Ôn should và shouldn’t'], ['skills-2', 'viet-doan-ngan', 'Luyện viết lời chúc']],
]

export function wrapUpFor(unit, statements) {
  const project = projects[unit.id - 1]
  if (!project) return null
  const [title, objective, steps, sampleItems, sampleLine] = project
  return {
    project: { title, objective, steps, sampleItems, sampleLine, materials: ['Giấy hoặc vở', 'Bút chì', unit.id === 4 ? 'Thước kẻ' : 'Bút màu (nếu có)'],
      checklist: ['Em đã chuẩn bị vật liệu.', 'Em đã chọn ý tưởng và từ khóa.', 'Em đã kiểm tra phần tiếng Anh.'] },
    assessment: statements.map((statement, index) => {
      const [lesson, activity, label] = objectiveLessons[unit.id - 1][index]
      return { statement, lesson, activity, label }
    }),
  }
}

export const projectNotesLimit = 2000

export function projectDraft(project, response) {
  const notes = typeof response === 'string' ? response : typeof response?.notes === 'string' ? response.notes : ''
  return { notes: notes.slice(0, projectNotesLimit), checklist: Object.fromEntries(project.checklist.flatMap((_, i) =>
    response?.checklist?.[i] === true ? [[i, true]] : [])) }
}

export function wordMatching(words) {
  return {
    type: 'matching', prompt: 'Nối mỗi từ với nghĩa tiếng Việt.', promptLang: 'vi',
    items: words.map(word => ({ id: word.id, label: word.word })),
    targets: [...words].reverse().map(word => ({ id: `meaning-${word.id}`, label: word.meaning, lang: 'vi' })),
    correct: Object.fromEntries(words.map(word => [word.id, `meaning-${word.id}`])),
  }
}

export function grammarBlank(question) {
  return { ...question, type: 'blank', correct: [question.options[question.correct]] }
}

const labels = { n: 'Danh từ', np: 'Cụm danh từ', adj: 'Tính từ', v: 'Động từ', vp: 'Cụm động từ' }
const wordTypes = [
  ['n', 'n', 'np', 'n'], ['np', 'n', 'n', 'n'], ['adj', 'adj', 'adj', 'adj'],
  ['n', 'n', 'adj', 'adj'], ['n', 'n', 'n', 'n'], ['np', 'v', 'n', 'n'],
  ['n', 'n', 'n', 'n'], ['n', 'n', 'n', 'n'], ['n', 'n', 'n', 'n'],
  ['n', 'np', 'np', 'np'], ['v', 'v', 'n', 'v'], ['v', 'v', 'v', 'vp'],
]

export function wordMedia(unit, index) {
  const publishedSample = unit <= 6
  const id = `${unit}-${index + 1}`
  return {
    partOfSpeech: labels[wordTypes[unit - 1][index]],
    illustration: publishedSample ? `/vocabulary/${id}.webp` : undefined,
    audioSrc: publishedSample ? `/sample-audio/${id}.mp3` : undefined,
  }
}

export const sampleSound = word => `/sample-audio/${word}.mp3`

export const pronunciationSamples = [
  {
    sounds: [{ symbol: '/ɪ/', tip: 'Thả lỏng môi và đọc âm ngắn.', words: ['ship', 'sit'] }, { symbol: '/iː/', tip: 'Hơi kéo môi sang hai bên và giữ âm lâu hơn.', words: ['sheep', 'seat'] }],
    contrast: 'Nghe độ dài: ship có âm ngắn, còn sheep có âm dài.',
  },
  {
    sounds: [{ symbol: '/s/', tip: 'Để hơi thoát qua kẽ răng; cổ họng không rung.', words: ['sip', 'bus'] }, { symbol: '/z/', tip: 'Giữ vị trí miệng như /s/, nhưng để cổ họng rung.', words: ['zip', 'buzz'] }],
    contrast: 'Nghe tiếng hơi ở /s/ và tiếng rung nhẹ ở /z/.',
  },
  {
    sounds: [{ symbol: '/ʃ/', tip: 'Hơi tròn môi và thổi hơi liên tục.', words: ['shoe', 'shop'] }, { symbol: '/tʃ/', tip: 'Chặn hơi bằng lưỡi một nhịp rồi bật ra thành /ʃ/.', words: ['chew', 'chop'] }],
    contrast: '/ʃ/ có thể kéo dài; /tʃ/ bắt đầu bằng một tiếng bật ngắn.',
  },
  {
    sounds: [{ symbol: '/æ/', tip: 'Mở miệng rộng, giữ lưỡi thấp và hơi hướng về phía trước.', words: ['cap', 'bag'] }, { symbol: '/ʌ/', tip: 'Thả lỏng môi, mở miệng vừa phải, giữ lưỡi ở giữa.', words: ['cup', 'bug'] }],
    contrast: 'So sánh nguyên âm ở giữa: cap mở miệng rộng hơn cup.',
  },
  {
    sounds: [{ symbol: '/f/', tip: 'Chạm nhẹ răng trên vào môi dưới và thổi hơi.', words: ['fan', 'fine'] }, { symbol: '/v/', tip: 'Giữ vị trí như /f/, đồng thời để cổ họng rung.', words: ['van', 'vine'] }],
    contrast: 'fan và van có vị trí môi giống nhau; chỉ /v/ có rung.',
  },
  {
    sounds: [{ symbol: '/p/', tip: 'Khép hai môi rồi bật hơi ra, không rung cổ họng.', words: ['pin', 'pack'] }, { symbol: '/b/', tip: 'Khép hai môi rồi mở ra; cổ họng có rung.', words: ['bin', 'back'] }],
    contrast: 'Nghe âm đầu của pin và bin. /p/ có hơi bật rõ hơn.',
  },
]

const grammarQuestion = (prompt, options, correct, explanation) => ({ prompt, options, correct, explanation, explanationLang: 'vi' })

export const grammarSamples = [
  [{ title: 'Present simple',
    explanation: 'Dùng thì hiện tại đơn để nói về thói quen hoặc điều thường đúng.',
    forms: [['Khẳng định', 'I / You / We / They + V'], ['Với he, she, it', 'He / She / It + V-s / V-es'], ['Câu hỏi', 'Do / Does + chủ ngữ + V?']],
    examples: ['I walk to school every day.', 'She studies English on Mondays.', 'Does he play at break time?'],
    remember: 'Sau do hoặc does, động từ giữ nguyên: Does she study? Không dùng “studies” ở đây.',
    questions: [
      grammarQuestion('Lan ___ to school at seven.', ['walk', 'walks', 'walking'], 1, 'Lan là “she”, nên dùng “walks”.'),
      grammarQuestion('___ you read in the library after class?', ['Does', 'Are', 'Do'], 2, 'Dùng do với chủ ngữ you.'),
    ],
  }],
  [{ title: 'Prepositions of place',
    explanation: 'Giới từ chỉ vị trí cho biết đồ vật ở đâu: in (trong), on (trên), under (dưới), next to (bên cạnh).',
    forms: [['Nói vị trí', 'Chủ ngữ + am / is / are + giới từ + danh từ']],
    examples: ['My books are on the shelf.', 'The shoes are under the bed.', 'The lamp is next to the sofa.'],
    remember: 'On dùng khi vật nằm trên bề mặt. Under dùng khi vật nằm bên dưới.',
    questions: [
      grammarQuestion('The pencils are inside the box. They are ___ the box.', ['in', 'on', 'next to'], 0, 'In có nghĩa là ở trong.'),
      grammarQuestion('The cat is below the chair. It is ___ the chair.', ['on', 'under', 'in'], 1, 'Under có nghĩa là ở dưới.'),
    ],
  }, { title: 'Possessive case',
    explanation: 'Dùng dấu nháy để cho biết một đồ vật thuộc về ai.',
    forms: [['Một người', 'Tên hoặc danh từ số ít + ’s + đồ vật'], ['Số nhiều tận cùng bằng s', 'Danh từ số nhiều + ’ + đồ vật']],
    examples: ['This is Mai’s bedroom.', 'That is my brother’s desk.', 'The girls’ books are on the table.'],
    remember: 'Mai’s desk là bàn của Mai. Với girls đã có s, chỉ thêm dấu nháy: girls’ books.',
    questions: [
      grammarQuestion('The pencil belongs to Tom. It is ___ pencil.', ['Toms', 'Tom’s', 'Tom'], 1, 'Thêm ’s sau tên Tom.'),
      grammarQuestion('The room belongs to two girls. It is the ___ room.', ['girl’s', 'girls', 'girls’'], 2, 'Girls đã có s nên chỉ thêm dấu nháy.'),
    ],
  }],
  [{ title: 'Present continuous',
    explanation: 'Dùng thì hiện tại tiếp diễn để nói về việc đang xảy ra lúc này.',
    forms: [['Khẳng định', 'Chủ ngữ + am / is / are + V-ing'], ['Phủ định', 'Chủ ngữ + am / is / are + not + V-ing']],
    examples: ['I am drawing a poster.', 'Trang is cutting some paper.', 'They aren’t playing football right now.'],
    remember: 'Nhớ có cả am, is hoặc are và động từ đuôi -ing: They are drawing.',
    questions: [
      grammarQuestion('Look! Binh ___ a green tree.', ['are drawing', 'draw', 'is drawing'], 2, 'Binh là “he”, dùng is + drawing.'),
      grammarQuestion('We ___ our poster right now.', ['are making', 'makes', 'is making'], 0, 'Với we, dùng are + V-ing.'),
    ],
  }],
  [{ title: 'Comparative adjectives',
    explanation: 'Dùng so sánh hơn để nêu điểm khác nhau giữa hai người, vật hoặc nơi chốn.',
    forms: [['Tính từ ngắn', 'A + be + tính từ-er + than + B'], ['Nhiều tính từ dài', 'A + be + more + tính từ + than + B']],
    examples: ['The park is quieter than the market.', 'This street is more crowded than my street.'],
    remember: 'Một số từ đổi cách viết: busy → busier. Khi nêu đối tượng thứ hai, nhớ dùng than.',
    questions: [
      grammarQuestion('The market is ___ than the park.', ['busy', 'busier', 'busiest'], 1, 'Busy đổi y thành i rồi thêm -er: busier.'),
      grammarQuestion('The square is ___ crowded than my street.', ['most', 'many', 'more'], 2, 'Dùng more trước crowded khi so sánh hai nơi.'),
    ],
  }],
  [{ title: 'Must and mustn’t',
    explanation: 'Must nói việc cần làm theo quy định; mustn’t nói việc không được làm.',
    forms: [['Quy định', 'Chủ ngữ + must / mustn’t + V nguyên mẫu']],
    examples: ['You must stay on the path.', 'You mustn’t leave rubbish by the lake.'],
    remember: 'Động từ sau must hoặc mustn’t không thêm to hay -s.',
    questions: [
      grammarQuestion('It is not allowed. You ___ swim here.', ['must', 'mustn’t', 'are'], 1, 'Dùng mustn’t cho việc không được làm.'),
      grammarQuestion('We must ___ with the group.', ['stay', 'stays', 'to stay'], 0, 'Dùng động từ nguyên mẫu stay, không có to.'),
    ],
  }],
  [{ title: 'Should and shouldn’t',
    explanation: 'Dùng should để khuyên nên làm gì và shouldn’t để khuyên không nên làm gì.',
    forms: [['Lời khuyên', 'Chủ ngữ + should / shouldn’t + V nguyên mẫu']],
    examples: ['You should greet your relatives.', 'You shouldn’t stay up too late.'],
    remember: 'Should là lời khuyên, không phải quy định bắt buộc.',
    questions: [
      grammarQuestion('It’s a good idea. You ___ say “Happy New Year!”', ['shouldn’t', 'are', 'should'], 2, 'Dùng should để đưa ra lời khuyên tích cực.'),
      grammarQuestion('You should ___ your grandparents.', ['visits', 'visit', 'to visit'], 1, 'Sau should dùng động từ nguyên mẫu visit.'),
    ],
  }],
]

export function vocabularyQuestions(words) {
  if (words.length < 2) return []
  return words.slice(0, 3).map((word, index) => {
    const options = words.filter(item => item !== word).slice(0, 2).map(item => item.word)
    const correct = (index + 1) % (options.length + 1)
    options.splice(correct, 0, word.word)
    return { prompt: `Từ nào có nghĩa là “${word.meaning}”?`, promptLang: 'vi', options, correct, explanation: `${word.word}: ${word.meaning}.`, explanationLang: 'vi' }
  })
}

export function soundQuestions(sample) {
  const [first, second] = sample.sounds
  return [[second, 0], [first, 1], [second, 1], [first, 0]].map(([sound, index]) => {
    const word = sound.words[index]
    return {
      prompt: 'Nghe từ mẫu. Em nhận ra âm nào?', promptLang: 'vi',
      options: [first.symbol, second.symbol], correct: sample.sounds.indexOf(sound),
      audio: word, audioSrc: sampleSound(word), explanation: `Từ “${word}” có âm ${sound.symbol}.`, explanationLang: 'vi',
    }
  })
}

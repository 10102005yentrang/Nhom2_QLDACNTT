const choice = (prompt, options, correct, explanation) => ({ type: 'choice', prompt, options, correct, explanation })
const truth = (prompt, correct, explanation) => ({ type: 'boolean', prompt, correct, explanation })
const blank = (prompt, correct, explanation) => ({ type: 'blank', prompt, correct, explanation })
const match = (prompt, left, right, order, explanation) => ({
  type: 'matching', prompt,
  items: left.map((label, i) => ({ id: `item-${i}`, label })),
  targets: right.map((label, i) => ({ id: `target-${i}`, label })),
  correct: Object.fromEntries(order.map((target, i) => [`item-${i}`, `target-${target}`])),
  explanation,
})

const topics = [
  {
    reading: {
      title: 'A new school morning',
      paragraphs: [
        'On Monday, An walks to his new school with his sister. Before he leaves home, he puts a notebook and a blue pencil case in his school bag. In the morning, he has English and maths. In English class, everyone makes a name card.',
        'At break time, An meets Nhi in the playground. She invites him to play a word game. After school, they read in the library for ten minutes. An borrows a book about animals and takes it home.',
      ],
      glossary: [['name card', 'thẻ tên'], ['at break time', 'vào giờ ra chơi'], ['borrow', 'mượn']],
      questions: [
        choice('What is the passage mainly about?', ['Making a book about animals', 'An’s day at his new school', 'Nhi’s walk home'], 1, 'The passage follows An from the start of his school day to the library visit.'),
        truth('An meets Nhi before his morning classes.', false, 'He meets Nhi at break time.'),
        blank('After school, An reads in the library for ___ minutes.', ['ten', '10'], 'The second paragraph says they read for ten minutes.'),
      ],
    },
    listening: {
      title: 'Mai’s Monday',
      transcript: [
        'Hi, I’m Mai. On Mondays I wear my school uniform. I have maths first. After maths, I have English. At lunchtime I sit with my friend Linh, and we talk about our books.',
        'After school, Linh goes to the playground to play badminton. I go to the library and read for a few minutes before I go home.',
      ],
      questions: [
        choice('Which lesson does Mai have first?', ['English', 'Art', 'Maths'], 2, 'Mai says she has maths first.'),
        truth('Mai and Linh talk about their books at lunchtime.', true, 'Mai talks about books with Linh at lunchtime.'),
        blank('Linh plays ___ after school.', ['badminton'], 'Linh goes to the playground to play badminton.'),
        match('Match each person to the place she goes after school.', ['Mai', 'Linh'], ['the playground', 'the library'], [1, 0], 'Mai reads in the library; Linh plays in the playground.'),
      ],
    },
  },
  {
    reading: {
      title: 'A quiet corner',
      paragraphs: [
        'My cousin lives in a small house with two bedrooms. In the living room, a blue sofa is next to the window. There is a small table in front of the sofa. We often do our homework at this table after school.',
        'Our cat sleeps under the table when the room is quiet. When it rains, my cousin and I sit on the sofa and read. The living room is small, but there is a place for everyone, even the cat.',
      ],
      glossary: [['in front of', 'ở trước'], ['quiet', 'yên tĩnh']],
      questions: [
        choice('Where is the blue sofa?', ['Next to the window', 'Behind the door', 'In the bedroom'], 0, 'The first paragraph puts the sofa next to the window.'),
        truth('The cat sleeps on the table when the room is quiet.', false, 'The cat sleeps under the table.'),
        blank('The cousins sit on the sofa and read when it ___.', ['rains'], 'The second paragraph begins with “When it rains”.'),
      ],
    },
    listening: {
      title: 'A tour of my bedroom',
      transcript: [
        'Welcome to my bedroom. My books are on the shelf above my desk. My school bag is next to the door, so I can pick it up when I leave.',
        'Look under my bed. There is a green box with my toy cars inside. I keep my old notebooks in the cupboard. I put a small lamp on my desk so I can read in the evening.',
      ],
      questions: [
        choice('What is inside the green box?', ['Old notebooks', 'Toy cars', 'School books'], 1, 'The speaker keeps toy cars in the green box.'),
        truth('The school bag is on the shelf.', false, 'The school bag is next to the door.'),
        blank('There is a small ___ on the desk.', ['lamp'], 'The speaker puts a lamp on the desk for evening reading.'),
        match('Match the items to their places.', ['books', 'old notebooks'], ['in the cupboard', 'on the shelf'], [1, 0], 'The books are on the shelf and the old notebooks are in the cupboard.'),
      ],
    },
  },
  {
    reading: {
      title: 'The shared pencil box',
      paragraphs: [
        'Binh is quiet when he meets new people. His friend Thu is friendly and likes to share her coloured pencils. Today they are making a poster about their school garden. Binh is drawing trees, and Thu is writing the title.',
        'Two classmates come over to help. Thu shares a green pencil with one classmate. Binh shows the other classmate where to draw a path. When the poster is finished, they hang it near the classroom door.',
      ],
      glossary: [['coloured pencils', 'bút chì màu'], ['path', 'lối đi'], ['hang', 'treo']],
      questions: [
        choice('What are the students making?', ['A card for a friend', 'A poster about the school garden', 'A map of their town'], 1, 'Their poster is about the school garden.'),
        truth('Binh writes the title of the poster.', false, 'Thu writes the title; Binh draws trees.'),
        blank('Thu shares a ___ pencil with a classmate.', ['green'], 'The second paragraph mentions a green pencil.'),
      ],
    },
    listening: {
      title: 'Making a poster together',
      transcript: [
        'Look at my friends! Hoa is cutting some blue paper. Phuc is looking for a red pencil, and I am drawing a kite for our poster. Our art teacher gives Phuc a pencil from her box.',
        'We put the kite at the top of the poster. Next, Hoa writes the title in black. We want to finish the poster before lunch.',
      ],
      questions: [
        choice('What is the speaker drawing?', ['A tree', 'A bird', 'A kite'], 2, 'The speaker is drawing a kite for the poster.'),
        truth('The group wants to finish after lunch.', false, 'They want to finish before lunch.'),
        blank('Hoa writes the title in ___.', ['black'], 'The speaker says that Hoa writes the title in black.'),
        match('Match the friends to what they are doing at the start.', ['Hoa', 'Phuc'], ['looking for a pencil', 'cutting paper'], [1, 0], 'Hoa is cutting paper and Phuc is looking for a pencil.'),
      ],
    },
  },
  {
    reading: {
      title: 'Two streets, one neighbourhood',
      paragraphs: [
        'My street is quiet in the evening. The street next to it is busier because it has a small market. On Saturdays, my brother and I walk to the bakery near the park. The baker usually puts fresh bread by the front window.',
        'Sometimes we take our bread to the square and eat it under a tree. A lot of people pass through the square at noon, so we often go in the morning. We like to watch people on their way to the market.',
      ],
      glossary: [['busier', 'nhộn nhịp hơn'], ['at noon', 'vào buổi trưa'], ['pass through', 'đi qua']],
      questions: [
        choice('Why is the next street busier?', ['It has a small market.', 'It is next to a school.', 'It has a new park.'], 0, 'The market makes the next street busier.'),
        truth('The bakery is near the park.', true, 'The first paragraph says the bakery is near the park.'),
        blank('The speaker and their brother often go to the square in the ___.', ['morning'], 'They often go in the morning because it gets busy at noon.'),
      ],
    },
    listening: {
      title: 'From the square to the bakery',
      transcript: [
        'Start at the square. Walk straight ahead, then turn right at the big tree. There is a small bookshop on that street. The bakery is next to the bookshop, and the park is across from the bakery.',
        'The bakery opens at eight in the morning. If you get there early, you can sit on a bench in the park while you wait.',
      ],
      questions: [
        choice('Where does the route start?', ['At the market', 'At the square', 'At the park'], 1, 'The directions begin at the square.'),
        truth('You turn left at the big tree.', false, 'The speaker says to turn right.'),
        blank('The bakery opens at ___ in the morning.', ['eight', '8', '8:00'], 'The speaker says the bakery opens at eight.'),
        match('Match the places with their positions.', ['the bakery', 'the park'], ['across from the bakery', 'next to the bookshop'], [1, 0], 'The bakery is next to the bookshop; the park is across from the bakery.'),
      ],
    },
  },
  {
    reading: {
      title: 'A walk by the water',
      paragraphs: [
        'Our group walks through a valley to see a waterfall. We bring water and a light jacket in a backpack. We stop near a small bridge to draw the mountains. The guide asks us to stay on the path.',
        'At the waterfall, we sit on a dry rock and drink some water. We keep our rubbish in a small bag until we find a bin near the bridge. When we leave, the valley is as peaceful and clean as when we arrived.',
      ],
      glossary: [['valley', 'thung lũng'], ['bridge', 'cây cầu'], ['rubbish', 'rác']],
      questions: [
        choice('Why does the group walk through the valley?', ['To swim in the river', 'To visit a cave', 'To see a waterfall'], 2, 'The first sentence gives the reason for the walk.'),
        truth('The group leaves its rubbish at the waterfall.', false, 'They keep the rubbish until they find a bin.'),
        blank('The group stops near a small ___ to draw the mountains.', ['bridge'], 'They stop to draw near a small bridge.'),
      ],
    },
    listening: {
      title: 'Before the nature walk',
      transcript: [
        'Welcome to the nature walk. You must stay with your group, and you must not leave rubbish behind. Put your water bottle in your backpack before we start.',
        'Our first stop is the wooden bridge. We will take photos at the waterfall after that. You can eat your lunch at the picnic area, but please keep the path clear.',
      ],
      questions: [
        choice('Where is the first stop?', ['The wooden bridge', 'The waterfall', 'The picnic area'], 0, 'The guide says the wooden bridge is the first stop.'),
        truth('The guide allows visitors to leave rubbish behind.', false, 'The guide asks visitors not to leave rubbish behind.'),
        blank('Put your water bottle in your ___.', ['backpack'], 'The guide asks everyone to pack a water bottle in a backpack.'),
        match('Match the activities to the places.', ['taking photos', 'eating lunch'], ['the picnic area', 'the waterfall'], [1, 0], 'There is a photo stop at the waterfall and lunch at the picnic area.'),
      ],
    },
  },
  {
    reading: {
      title: 'A visit on the first day',
      paragraphs: [
        'On the first morning of Tet, Linh wears a new shirt and visits her grandparents. She brings a handmade card with a yellow flower on it. Her grandparents read the card and give her lucky money in a red envelope.',
        'Later, the family shares a meal and tells stories from the past year. After lunch, Linh helps her grandfather water the flowers by the door. She takes a photo of the flowers to show her friends.',
      ],
      glossary: [['handmade', 'làm bằng tay'], ['envelope', 'phong bao'], ['water the flowers', 'tưới hoa']],
      questions: [
        choice('What does Linh bring to her grandparents?', ['A yellow shirt', 'A box of sweets', 'A handmade card'], 2, 'Linh brings a card with a yellow flower on it.'),
        truth('The family tells stories during the visit.', true, 'The family shares stories from the past year.'),
        blank('The lucky money is in a ___ envelope.', ['red'], 'The grandparents give Linh a red envelope.'),
      ],
    },
    listening: {
      title: 'Tet at my aunt’s house',
      transcript: [
        'My favourite part of Tet is visiting my aunt. We help decorate her living room before lunch. My brother puts yellow flowers by the window, and I lay out some sweets on the table.',
        'In the evening, we look at the lights from the balcony. Before we go home, my aunt gives each of us a small red envelope.',
      ],
      questions: [
        choice('Who is the speaker visiting?', ['A school friend', 'An aunt', 'A neighbour'], 1, 'The speaker enjoys visiting an aunt at Tet.'),
        truth('They decorate the living room after lunch.', false, 'They decorate it before lunch.'),
        blank('They look at the lights from the ___.', ['balcony'], 'They look at the lights from the balcony in the evening.'),
        match('Match each item with its place.', ['yellow flowers', 'sweets'], ['on the table', 'by the window'], [1, 0], 'The flowers go by the window and the sweets go on the table.'),
      ],
    },
  },
]

export function comprehensionFor(unitId, illustration) {
  const topic = topics[unitId - 1]
  if (!topic) return null
  const { questions: readingQuestions, ...reading } = topic.reading
  const { questions: listeningQuestions, ...listening } = topic.listening
  return {
    reading: {
      instructions: 'Read for the main idea first. Then look back at the passage as you answer the questions.',
      explanation: 'Đọc lướt để hiểu ý chính, rồi đọc lại để tìm chi tiết.',
      material: { kind: 'reading', ...reading, illustration },
      questions: readingQuestions,
    },
    listening: {
      instructions: 'Listen once for the main idea. Listen again to check the details, then submit your answers.',
      explanation: 'Em có thể nghe lại khi đang trả lời. Lời nghe sẽ hiện sau khi nộp bài.',
      material: { kind: 'listening', ...listening, illustration, src: `/sample-audio/listening-unit-${unitId}.mp3` },
      questions: listeningQuestions,
    },
  }
}

const topics = [
  {
    speaking: {
      title: 'My school morning',
      instructions: 'Imagine a new classmate asks about your school day. Describe two things you do and ask one question.',
      patterns: ['Before class, I …', 'At break time, I usually …', 'What do you do after school?'],
      dialogue: ['What do you do at break time?', 'I usually play a word game in the playground.', 'What do you do after school?', 'I read in the library. What about you?'],
      cue: 'Chọn một việc trước giờ học và một việc vào giờ ra chơi.',
    },
    writing: {
      title: 'A school morning',
      outline: ['When do you get to school?', 'What do you do before class?', 'What do you do at break time?'],
      sample: 'I get to school at seven o’clock. Before class, I put my books on my desk. At break time, I play badminton with my friends in the playground. I like mornings at school.',
      guidance: 'Dùng cụm thời gian để sắp xếp các hoạt động. Kiểm tra xem các động từ có ở thì hiện tại đơn khi em nói về thói quen không.',
    },
    communication: {
      title: 'Meeting a new classmate',
      expressions: [['Hi, I’m …', 'Chào bạn, mình là …'], ['Is this Room Six?', 'Đây có phải phòng số 6 không?'], ['You can sit next to me.', 'Bạn có thể ngồi cạnh mình.']],
      situations: ['A new classmate sits next to you. How do you introduce yourself?', 'You are looking for Room Six. How do you check if you are in the right room?'],
      question: ['Which sentence asks whether this is Room Six?', ['You can sit next to me.', 'Is this Room Six?', 'My name is Nhi.'], 1, '“Is this Room Six?” checks the room number.'],
    },
  },
  {
    speaking: {
      title: 'A tour of my favourite room',
      instructions: 'Imagine you are showing a visitor your favourite room. Describe it and say where two things are.',
      patterns: ['This is my …', 'There is a … next to the …', 'The … is under the …'],
      dialogue: ['Which room do you like best?', 'I like my bedroom. There is a desk next to the window.', 'Where is your school bag?', 'It’s under the desk.'],
      cue: 'Nhìn quanh phòng hoặc tưởng tượng một căn phòng. Chọn hai đồ vật và vị trí của chúng.',
    },
    writing: {
      title: 'My favourite room',
      outline: ['Which room do you like best?', 'Where are two things in this room?', 'What do you like to do there?'],
      sample: 'My favourite room is the living room. There is a sofa next to the window. My books are on a small table in front of the sofa. I like reading there after school.',
      guidance: 'Dùng there is với một đồ vật và there are với nhiều đồ vật. Đọc lại các giới từ chỉ vị trí như on, under và next to.',
    },
    communication: {
      title: 'Welcoming a visitor',
      expressions: [['Welcome to my house!', 'Chào mừng bạn đến nhà mình!'], ['Where is …?', '… ở đâu?'], ['It’s next to the …', 'Nó ở bên cạnh …']],
      situations: ['A friend comes to your house for the first time. What do you say at the door?', 'Your guest asks where your school bag is. How do you answer?'],
      question: ['Which sentence welcomes someone into your home?', ['Where is my bag?', 'It is under the table.', 'Welcome to my house!'], 2, '“Welcome to my house!” is a greeting for a visitor.'],
    },
  },
  {
    speaking: {
      title: 'A friend at work',
      instructions: 'Describe a real or imaginary friend with two adjectives. Say what your friend is doing right now.',
      patterns: ['My friend is … and …', 'Right now, my friend is …', 'We are making … together.'],
      dialogue: ['Who is drawing the trees?', 'That’s Binh. He’s quiet and kind.', 'What are you doing together?', 'We are making a poster.'],
      cue: 'Chọn hai tính từ và một hành động. Dùng từ khóa thay vì viết sẵn từng câu.',
    },
    writing: {
      title: 'A short introduction to a friend',
      outline: ['Who is your friend?', 'Which two adjectives describe your friend?', 'What is your friend doing right now?'],
      sample: 'My friend Thu is friendly and creative. She often shares her pencils with me. Right now, she is drawing a bird for our class poster. I am helping her with the colours.',
      guidance: 'Khi miêu tả việc đang xảy ra, kiểm tra am, is hoặc are và động từ đuôi -ing. Dùng tính từ khi nói về tính cách.',
    },
    communication: {
      title: 'Joining a group',
      expressions: [['Can I join your group?', 'Mình có thể tham gia nhóm của bạn không?'], ['Of course!', 'Tất nhiên rồi!'], ['Can I help with the poster?', 'Mình có thể giúp làm áp phích không?']],
      situations: ['Your classmates are making a poster and you would like to help. What do you ask?', 'A friend asks to join your group. How do you welcome them?'],
      question: ['Which question asks for permission to join a group?', ['Can I join your group?', 'Where is my pencil?', 'Who is drawing a bird?'], 0, '“Can I join your group?” asks for permission to take part.'],
    },
  },
  {
    speaking: {
      title: 'Two places in my neighbourhood',
      instructions: 'Choose two familiar places. Describe one thing you can do there and compare the places.',
      patterns: ['There is a … near my house.', 'The … is quieter than the …', 'I like going there because …'],
      dialogue: ['Is the park quieter than the market?', 'Yes, it is. I like to sit under a tree there.', 'When do you visit the market?', 'I go there on Saturday mornings.'],
      cue: 'Chọn hai địa điểm, rồi ghi một từ khóa để so sánh, ví dụ quiet hoặc crowded.',
    },
    writing: {
      title: 'Comparing two places',
      outline: ['Which two places are you comparing?', 'Which place is quieter or busier?', 'Which place do you enjoy visiting, and why?'],
      sample: 'There is a market near my house and a small park next to it. The market is busier than the park in the morning. The park is quieter than the market. I like going to the park because I can read there.',
      guidance: 'Dùng than khi nêu địa điểm thứ hai. Đọc lại xem mỗi câu so sánh đã có đủ hai địa điểm chưa.',
    },
    communication: {
      title: 'Asking for directions',
      expressions: [['Excuse me, is there a bakery near here?', 'Xin lỗi, gần đây có tiệm bánh không?'], ['Turn left at the tree.', 'Rẽ trái ở chỗ cái cây.'], ['Thanks for your help.', 'Cảm ơn bạn đã giúp.']],
      situations: ['You are at the town square and want to find a bakery. What do you ask?', 'A visitor wants to get to a place you know. Give them two simple directions.'],
      question: ['Which sentence tells someone to turn left?', ['Walk straight ahead.', 'Turn left at the tree.', 'The park is quiet.'], 1, '“Turn left at the tree” gives the direction and the landmark.'],
    },
  },
  {
    speaking: {
      title: 'A guide for a nature walk',
      instructions: 'Pretend you are the guide on a nature walk. Tell visitors one thing they can see and two rules.',
      patterns: ['You can see a …', 'You must …', 'You mustn’t …'],
      dialogue: ['What can we see on the walk?', 'You can see a waterfall.', 'Can we leave the path?', 'No. You must stay with the group.'],
      cue: 'Chọn một cảnh đẹp và ghi một điều cần làm, một điều không được làm.',
    },
    writing: {
      title: 'Getting ready for a nature walk',
      outline: ['What will you put in your backpack?', 'What must visitors do on the walk?', 'What mustn’t visitors do?'],
      sample: 'I put water and a light jacket in my backpack. We must stay with our group. We mustn’t leave rubbish near the waterfall. I bring a small bag for rubbish.',
      guidance: 'Sau must và mustn’t, dùng động từ nguyên mẫu. Kiểm tra xem hai quy định của em có dễ hiểu không.',
    },
    communication: {
      title: 'Asking a guide about rules',
      expressions: [['Can we go into the cave?', 'Chúng em có thể vào hang không?'], ['Only with a guide.', 'Chỉ khi có hướng dẫn viên đi cùng.'], ['We must stay on the path.', 'Chúng ta phải đi trên lối mòn.']],
      situations: ['You want to know whether you can visit a cave. What do you ask the guide?', 'A visitor starts walking off the path. How do you remind them of the rule?'],
      question: ['Which sentence gives a rule about staying on the path?', ['We must stay on the path.', 'We can see a waterfall.', 'Is there a cave?'], 0, '“Must” tells the visitor that staying on the path is required.'],
    },
  },
  {
    speaking: {
      title: 'My first morning of Tet',
      instructions: 'Tell a visitor about one Tet tradition you enjoy. Then give the visitor a friendly suggestion.',
      patterns: ['At Tet, my family usually …', 'On the first morning, I …', 'You should …'],
      dialogue: ['What do you do on the first day of Tet?', 'I visit my relatives and wish them good health.', 'What should I say when I visit?', 'You should say “Happy New Year!”'],
      cue: 'Nghĩ về một hoạt động ngày Tết và một lời khuyên cho khách.',
    },
    writing: {
      title: 'A Tet message for a friend',
      outline: ['How will you greet your friend?', 'Which Tet activity do you want to tell them about?', 'What New Year wish will you share?'],
      sample: 'Hi Linh,\nHappy New Year! On the first morning of Tet, I visit my grandparents. We decorate the living room with yellow flowers. I wish you good health and a happy year!',
      guidance: 'Bắt đầu bằng lời chào và kết thúc bằng lời chúc. Chọn một chi tiết cụ thể để bạn em dễ hình dung.',
    },
    communication: {
      title: 'Greeting relatives at Tet',
      expressions: [['Happy New Year!', 'Chúc mừng năm mới!'], ['I wish you good health.', 'Cháu chúc ông bà mạnh khỏe.'], ['Thank you for the lucky money.', 'Cháu cảm ơn vì tiền lì xì.']],
      situations: ['You visit an older relative on the first day of Tet. What greeting and wish do you say?', 'A relative gives you a red envelope. How do you thank them?'],
      question: ['Which sentence wishes someone good health?', ['Happy New Year!', 'Thank you for the lucky money.', 'I wish you good health.'], 2, '“I wish you good health” is a wish about health.'],
    },
  },
]

export function practiceFor(unit, sample) {
  const topic = topics[unit.id - 1]
  if (!topic) return null
  const vocabulary = unit.words.map(({ word, meaning }) => [word, meaning])
  const [prompt, options, correct, explanation] = topic.communication.question
  return {
    speaking: { ...topic.speaking, vocabulary, checklist: ['Em đã nói ít nhất hai câu về chủ đề.', 'Em dùng từ hoặc mẫu câu phù hợp với ý mình.', 'Em nói đủ chậm để nghe rõ từng ý.'] },
    writing: { ...topic.writing, vocabulary, instructions: sample.writing, checklist: ['Bài viết trả lời các câu hỏi gợi ý.', 'Em dùng từ phù hợp với chủ đề.', 'Em đã đọc lại và kiểm tra cách viết câu.'] },
    communication: { ...topic.communication, dialogue: sample.dialogue, checklist: ['Em đã tự luyện cả hai vai.', 'Em chọn cách nói phù hợp với tình huống.', 'Em đã thử trả lời bằng lời của mình.'] },
    expressionQuiz: {
      instructions: 'Choose the expression that matches the meaning or purpose in the question.',
      explanation: 'Bài này chỉ chấm câu hỏi có một đáp án xác định, không chấm phần luyện giao tiếp.',
      questions: [{ type: 'choice', prompt, options, correct, explanation }],
    },
  }
}

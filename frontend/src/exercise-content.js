export const schoolExercise = {
  instructions: 'Choose the best answer, type the missing word, match the pairs, or sort the words. Submit when you’re ready.',
  explanation: 'Ôn lại từ vựng về trường học và thì hiện tại đơn. Em có thể sửa câu trả lời trước khi nộp.',
  questions: [
    {
      type: 'choice', prompt: 'Where do students usually play at break time?',
      options: ['In the classroom', 'In the playground', 'On the school bus'],
      correct: 1, explanation: 'Students usually play in the playground at break time.',
    },
    {
      type: 'boolean', prompt: 'A school uniform is clothing that students wear to school.',
      correct: true, explanation: 'Students wear a school uniform to school.',
    },
    {
      type: 'blank', prompt: 'Complete the sentence with the correct form of “study”: Mai ___ English every Monday.',
      correct: ['studies'], explanation: 'With Mai (she), change “study” to “studies” in the present simple.',
    },
    {
      type: 'matching', prompt: 'Match each school word to its Vietnamese meaning.',
      items: [{ id: 'room', label: 'classroom' }, { id: 'bag', label: 'school bag' }, { id: 'yard', label: 'playground' }],
      targets: [{ id: 'yard-vi', label: 'sân chơi', lang: 'vi' }, { id: 'room-vi', label: 'phòng học', lang: 'vi' }, { id: 'bag-vi', label: 'cặp sách', lang: 'vi' }],
      correct: { room: 'room-vi', bag: 'bag-vi', yard: 'yard-vi' },
    },
    {
      type: 'classification', prompt: 'Sort the words into school places and things you can carry.',
      items: [{ id: 'library', label: 'library' }, { id: 'pencil', label: 'pencil' }, { id: 'yard', label: 'playground' }, { id: 'notebook', label: 'notebook' }],
      targets: [{ id: 'places', label: 'School places' }, { id: 'things', label: 'Things you can carry' }],
      correct: { library: 'places', pencil: 'things', yard: 'places', notebook: 'things' },
    },
  ],
}

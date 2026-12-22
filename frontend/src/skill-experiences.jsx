import { ArrowLeft, ArrowRight, AudioLines, Check, Layers, Lightbulb, List, RotateCcw } from 'lucide-react'
import { AudioPlayer, Button, WordActions, WordCard } from './components'
import { ExerciseQuestionCard } from './exercise-question'

function QuickPractice({ title, questions, study, updateStudy, practiceKey = 'practice' }) {
  const run = study[practiceKey]
  const setRun = update => updateStudy(current => ({ ...current, [practiceKey]: update(current[practiceKey]) }))
  const start = () => setRun(() => ({ index: 0, choice: null, answers: [], open: true }))
  const closed = !run?.open
  const finished = run?.index === questions.length
  const checked = run?.answers.length > run?.index
  if (!questions.length) return null
  return <section className="skill-practice" aria-label={title}>
    <div className="skill-practice-heading">
      <div><span className="eyebrow">LUYỆN TẬP MẪU</span><h3>{title}</h3><p>{questions.length} câu hỏi · Có thể làm lại</p></div>
      {closed ? <Button variant="secondary" onClick={run ? () => setRun(current => ({ ...current, open: true })) : start}>
        {finished ? 'Xem kết quả' : run ? 'Tiếp tục' : 'Bắt đầu'} <ArrowRight size={16} aria-hidden="true" />
      </Button> : <Button variant="secondary" onClick={() => setRun(current => ({ ...current, open: false }))}>Đóng bài tập</Button>}
    </div>
    {!closed && (finished ? <div className="practice-summary" role="status">
      <div><strong>Em đã làm xong!</strong><p>{run.answers.filter((answer, i) => questions[i].correct === answer).length}/{questions.length} câu đúng.</p></div>
      <Button variant="secondary" onClick={start}><RotateCcw size={16} aria-hidden="true" /> Làm lại</Button>
    </div> : <>
      <ExerciseQuestionCard key={run.index} heading="h4" question={questions[run.index]} index={run.index} checked={checked} answer={run.choice}
        onSelect={choice => setRun(current => ({ ...current, choice }))} />
      <div className="practice-controls">
        <span role="status">Câu {run.index + 1}/{questions.length}</span>
        {checked
          ? <Button onClick={() => setRun(current => current.answers.length > current.index ? { ...current, index: current.index + 1, choice: null } : current)}>
            {run.index === questions.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo'} <ArrowRight size={16} aria-hidden="true" />
          </Button>
          : <Button disabled={run.choice === null} onClick={() => setRun(current => current.answers.length === current.index && current.choice !== null ? { ...current, answers: [...current.answers, current.choice] } : current)}><Check size={16} aria-hidden="true" /> Kiểm tra</Button>}
      </div>
    </>)}
  </section>
}

export function VocabularyStudy({ words, questions = [], saved, toggleWord, study, updateStudy }) {
  const { view = 'cards', flipped = false } = study
  if (!words.length) return null
  const index = words[study.index] ? study.index : 0
  const word = words[index]
  function move(direction) {
    updateStudy(current => ({ ...current, index: Math.max(0, Math.min(words.length - 1, (words[current.index] ? current.index : 0) + direction)), flipped: false }))
  }
  return <div className="skill-study">
    <div className="skill-switchbar">
      <p className="activity-instruction">Xem tranh, nghe từ và thử nhớ nghĩa tiếng Việt.</p>
      <div className="skill-switch" role="group" aria-label="Cách xem từ vựng">
        <Button variant="secondary" aria-pressed={view === 'list'} onClick={() => updateStudy(current => ({ ...current, view: 'list' }))}><List size={16} aria-hidden="true" /> Danh sách</Button>
        <Button variant="secondary" aria-pressed={view === 'cards'} onClick={() => updateStudy(current => ({ ...current, view: 'cards' }))}><Layers size={16} aria-hidden="true" /> Thẻ từ</Button>
      </div>
    </div>
    {view === 'list' ? <div className="word-grid">{words.map(item => <WordCard key={item.id} word={item} saved={saved.includes(item.id)} onToggle={() => toggleWord(item.id)} rich />)}</div> :
      <div className="flashcard-deck">
        <div className="flashcard-meta"><span className="eyebrow" aria-live="polite">THẺ {index + 1}/{words.length}</span><WordActions word={word} saved={saved.includes(word.id)} onToggle={() => toggleWord(word.id)} /></div>
        <Button variant="secondary" className="flashcard-face" data-flipped={flipped} aria-pressed={flipped} onClick={() => updateStudy(current => ({ ...current, flipped: !current.flipped }))}>
          {word.illustration && <img src={word.illustration} alt="" width="312" height="312" />}
          <span className="flashcard-details">
            <span className="word-type">{word.partOfSpeech}</span>
            <strong className="flashcard-word" lang="en">{word.word}</strong>
            <span className="word-phonetic">{word.phonetic}</span>
            {flipped && <><strong className="flashcard-meaning">{word.meaning}</strong><span className="flashcard-example" lang="en">{word.example}</span></>}
            <span className="flashcard-hint"><RotateCcw size={15} aria-hidden="true" /> {flipped ? 'Lật về mặt từ' : 'Lật thẻ để xem nghĩa'}</span>
          </span>
        </Button>
        <div className="skill-nav">
          <Button variant="secondary" onClick={() => move(-1)} disabled={index === 0}><ArrowLeft size={16} aria-hidden="true" /> Từ trước</Button>
          <Button variant="secondary" onClick={() => move(1)} disabled={index === words.length - 1}>Từ tiếp theo <ArrowRight size={16} aria-hidden="true" /></Button>
        </div>
      </div>}
    {words.some(item => item.audioSrc) && <p className="study-media-note">Âm thanh mẫu dùng giọng đọc tổng hợp.</p>}
    <QuickPractice title="Luyện tập từ vựng" questions={questions} study={study} updateStudy={updateStudy} />
  </div>
}

function SoundWord({ word, src }) {
  return <span className="sound-word"><span lang="en">{word}</span><AudioPlayer text={word} src={src} compact label={`Nghe từ ${word}`} /></span>
}

export function PronunciationStudy({ words, sample, recordings = {}, questions = [], study, updateStudy, showCheck = true }) {
  if (!sample) return <>
    <p className="activity-instruction">Nghe từng từ và đọc lại thành tiếng.</p>
    <ul className="pronunciation-list">{words.map(word => <li key={word.id}><div><strong lang="en">{word.word}</strong><span>{word.phonetic}</span></div><AudioPlayer text={word.word} src={word.audioSrc} /></li>)}</ul>
  </>
  const [first, second] = sample.sounds
  return <div className="skill-study">
    <p className="activity-instruction">Nghe mỗi từ mẫu, dừng lại và đọc theo. Trang dùng giọng đọc tổng hợp và không thu âm.</p>
    <div className="sound-targets">{sample.sounds.map(sound => <section className="sound-target" key={sound.symbol}>
      <div className="sound-target-header"><span className="eyebrow">ÂM MỤC TIÊU</span><strong>{sound.symbol}</strong></div>
      <p>{sound.tip}</p>
      <div className="sound-word-list">{sound.words.map(word => <SoundWord key={word} word={word} src={recordings[word]} />)}</div>
    </section>)}</div>
    <section className="sound-contrast">
      <div><span className="tile-icon tile-icon--blue"><AudioLines size={20} aria-hidden="true" /></span><h3>So sánh hai âm</h3></div>
      <p>{sample.contrast}</p>
      <ul>{first.words.map((word, index) => <li key={word}><SoundWord word={word} src={recordings[word]} /><span aria-hidden="true">/</span><SoundWord word={second.words[index]} src={recordings[second.words[index]]} /></li>)}</ul>
    </section>
    {showCheck && <QuickPractice title="Nhận biết âm qua từ mẫu" questions={questions} study={study} updateStudy={updateStudy} />}
  </div>
}

export function GrammarStudy({ topics, study, updateStudy }) {
  const selected = topics[study.topic] ? study.topic : 0
  const topic = topics[selected]
  return <div className="skill-study">
    {topics.length > 1 && <div className="skill-switch" role="group" aria-label="Chọn chủ điểm ngữ pháp">{topics.map((item, index) =>
      <Button variant="secondary" key={item.title} lang="en" aria-pressed={selected === index} onClick={() => updateStudy(current => ({ ...current, topic: index }))}>{item.title}</Button>
    )}</div>}
    <div className="grammar-study-summary"><span className="eyebrow">CHỦ ĐIỂM MẪU</span><h3 lang="en">{topic.title}</h3><p>{topic.explanation}</p></div>
    {topic.forms.length > 0 && <section className="grammar-forms"><h3>Cấu trúc câu</h3><dl>{topic.forms.map(([name, form]) => <div key={name}><dt>{name}</dt><dd>{form}</dd></div>)}</dl></section>}
    <section className="grammar-samples"><h3>Ví dụ</h3><ul lang="en">{topic.examples.map(example => <li key={example}>{example}</li>)}</ul></section>
    <aside className="lesson-note"><Lightbulb size={20} aria-hidden="true" /><div><strong lang="en">Remember!</strong><p>{topic.remember}</p></div></aside>
    <QuickPractice key={topic.title} title="Luyện tập ngữ pháp" questions={topic.questions} study={study} updateStudy={updateStudy} practiceKey={`practice-${selected}`} />
  </div>
}

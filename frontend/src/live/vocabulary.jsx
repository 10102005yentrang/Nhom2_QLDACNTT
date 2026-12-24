import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { AudioPlayer, EmptyState, InputField, PageIntro, SelectField } from '../components'
import { usePage } from '../page'
import { unitName } from './model'
import { PageState, PartState } from './page-state'
import { useApi } from './use-api'

const MAX_RESULTS = 100 // giới hạn của máy chủ khi tìm trong mọi Unit

const wordTypes = { n: 'danh từ', v: 'động từ', adj: 'tính từ', adv: 'trạng từ', prep: 'giới từ', pron: 'đại từ', conj: 'liên từ', excl: 'thán từ', deter: 'từ hạn định',
  'modal verb': 'động từ khuyết thiếu', 'short form': 'dạng viết tắt' }
const wordTypeName = code => code.split(/[,/]/).map(part => wordTypes[part.trim().replace(/\.$/, '')] ?? part.trim()).join(', ')

export function LiveVocabulary() {
  const units = useApi('/api/units')
  const crumbs = [{ label: 'Từ vựng' }]
  usePage('Từ vựng', crumbs)
  if (!units.data) return <PageState requests={[units]} crumbs={crumbs} />
  return <WordSearch units={units.data.filter(unit => unit.access === 'OPEN')} />
}

function WordSearch({ units }) {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [settled, setSettled] = useState(query.trim())
  // Mở trang lần đầu thì xem Unit mới mở gần nhất, thay vì trang trống.
  const selected = params.get('unit') ?? String(units.at(-1)?.unit_id ?? 'all')
  const unit = units.find(item => String(item.unit_id) === selected)

  useEffect(() => {
    const timer = setTimeout(() => setSettled(query.trim()), 350)
    return () => clearTimeout(timer)
  }, [query])

  const search = new URLSearchParams({ ...(unit && { unit_id: unit.unit_id }), ...(settled && { q: settled }) })
  const request = useApi(search.size ? `/api/vocabulary?${search}` : null)
  const words = request.data
  const nameOf = id => { const found = units.find(item => item.unit_id === id); return found ? unitName(found) : '' }

  return <div className="live-page">
    <PageIntro kicker="TRA CỨU & ÔN TẬP" title="Từ vựng" description="Tra từ tiếng Anh hoặc nghĩa tiếng Việt trong các Unit em đã mở." />
    <div className="library-controls surface"><div className="field-row">
      <InputField id="word-query" label="Tìm từ" icon={Search} type="search" placeholder="Gõ từ hoặc nghĩa, có dấu hay không đều được" maxLength={100} value={query} autoCapitalize="none" onChange={event => setQuery(event.target.value)} />
      <SelectField id="word-unit" label="Unit" value={unit ? selected : 'all'} onChange={event => setParams({ unit: event.target.value }, { replace: true })}>
        <option value="all">Tất cả Unit đã mở</option>{units.map(item => <option key={item.unit_id} value={item.unit_id}>{unitName(item)} – {item.title}</option>)}
      </SelectField>
    </div></div>
    <div className="library-results-heading"><h2>{settled ? 'Kết quả tìm' : 'Danh sách từ'}</h2>
      <p role="status">{words && (unit || words.length < MAX_RESULTS ? `${words.length} từ` : `${MAX_RESULTS} từ đầu tiên, em gõ thêm chữ để tìm chính xác hơn`)}</p></div>
    {!search.size ? <EmptyState icon={Search} title="Em muốn tìm từ nào?" description="Gõ từ cần tìm, hoặc chọn một Unit để xem mọi từ." />
      : !words ? <PartState request={request} />
        : words.length ? <ul className="word-grid word-grid--library" role="list">{words.map(word => <WordCard key={word.vocab_id} word={word} place={unit ? '' : nameOf(word.unit_id)} />)}</ul>
          : <EmptyState icon={Search} title="Không tìm thấy từ phù hợp" description={settled ? 'Em thử từ khác, hoặc chọn “Tất cả Unit đã mở”.' : 'Unit này chưa có danh sách từ.'} />}
  </div>
}

function WordCard({ word, place }) {
  return <li className="word-card surface">
    <div className="word-card-top"><div><h3 lang="en">{word.word}</h3>{word.phonetic && <p className="word-phonetic">{word.phonetic}</p>}
      {word.part_of_speech && <span className="word-type">{wordTypeName(word.part_of_speech)}</span>}</div>
      {word.audio && <AudioPlayer src={word.audio.url} compact label={`Nghe từ ${word.word}`} />}</div>
    <p className="word-meaning">{word.meaning_vi}</p>{word.example && <p className="word-example" lang="en">{word.example}</p>}{place && <span className="unit-number">{place}</span>}
  </li>
}

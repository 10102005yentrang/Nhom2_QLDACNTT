import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { AudioPlayer, Button, EmptyState, InputField, PageIntro, SelectField } from '../components'
import { usePage } from '../page'
import { mediaUrl } from '../platform'
import { unitName } from './model'
import { PageState, PartState } from './page-state'
import { useApi } from './use-api'

const MAX_RESULTS = 100 // giới hạn của máy chủ khi tìm trong mọi Unit
const STEP = 30 // số từ hiện thêm mỗi lần; máy chủ đã tìm trên toàn bộ danh sách

const wordTypes = { n: 'danh từ', v: 'động từ', adj: 'tính từ', adv: 'trạng từ', prep: 'giới từ', pron: 'đại từ', conj: 'liên từ', excl: 'thán từ', deter: 'từ hạn định', det: 'từ hạn định', pronoun: 'đại từ',
  'modal verb': 'động từ khuyết thiếu', 'aux v': 'trợ động từ', pv: 'cụm động từ', vp: 'cụm động từ', 'short form': 'dạng viết tắt',
  'poss adj': 'tính từ sở hữu', 'poss det': 'tính từ sở hữu', 'obj pron': 'đại từ tân ngữ', 'ref pron': 'đại từ phản thân', 'excl adv': 'thán từ, trạng từ',
  'n (plural)': 'danh từ số nhiều', V2: 'dạng quá khứ', V3: 'dạng phân từ' }
export const wordTypeName = code => code.split(/[,/]/).map(part => wordTypes[part.trim().replace(/\.$/, '')] ?? part.trim()).join(', ')

// Review có tiêu đề trùng tên ("Review 1") thì chỉ hiện một lần.
const optionName = unit => unitName(unit) === unit.title ? unit.title : `${unitName(unit)} – ${unit.title}`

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
  // Mở trang lần đầu thì xem Unit mới mở gần nhất, thay vì trang trống. Review không có danh sách từ.
  const selected = params.get('unit') ?? String(units.findLast(item => item.unit_type !== 'REVIEW')?.unit_id ?? 'all')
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
        <option value="all">Tất cả Unit đã mở</option>{units.map(item => <option key={item.unit_id} value={item.unit_id}>{optionName(item)}</option>)}
      </SelectField>
    </div></div>
    <div className="library-results-heading"><h2>{settled ? 'Kết quả tìm' : 'Danh sách từ'}</h2>
      <p role="status">{words && (unit || words.length < MAX_RESULTS ? `${words.length} từ` : `${MAX_RESULTS} từ đầu tiên, em gõ thêm chữ để tìm chính xác hơn`)}</p></div>
    {!search.size ? <EmptyState icon={Search} title="Em muốn tìm từ nào?" description="Gõ từ cần tìm, hoặc chọn một Unit để xem mọi từ." />
      : !words ? <PartState request={request} />
        : words.length ? <WordList key={search} words={words} placeOf={word => unit ? '' : nameOf(word.unit_id)} />
          : <EmptyState icon={Search} title="Không tìm thấy từ phù hợp" description={settled ? 'Em thử từ khác, hoặc chọn “Tất cả Unit đã mở”.' : 'Unit này chưa có danh sách từ.'} />}
  </div>
}

function WordList({ words, placeOf }) {
  const [shown, setShown] = useState(STEP)
  const firstNew = useRef(null)
  const start = shown - STEP
  // Sang từ đầu tiên vừa hiện thêm: nút có thể đã biến mất, và người dùng bàn phím đọc tiếp được ngay.
  useEffect(() => { if (start > 0) firstNew.current?.focus({ preventScroll: true }) }, [start])
  return <>
    <ul className="word-grid word-grid--library" role="list">{words.slice(0, shown).map((word, index) =>
      <WordCard key={word.vocab_id} word={word} place={placeOf(word)} ref={index === start ? firstNew : undefined} />)}</ul>
    {shown < words.length && <div className="live-more"><p>Đang hiện {shown}/{words.length} từ</p>
      <Button variant="secondary" onClick={() => setShown(shown + STEP)}><ChevronDown size={16} aria-hidden="true" /> Xem thêm</Button></div>}
  </>
}

function WordCard({ word, place, ref }) {
  return <li className="word-card surface" ref={ref} tabIndex={-1}>
    <div className="word-card-top"><div><h3 lang="en">{word.word}</h3>{word.phonetic && <p className="word-phonetic">{word.phonetic}</p>}
      {word.part_of_speech && <span className="word-type">{wordTypeName(word.part_of_speech)}</span>}</div>
      {word.audio && <AudioPlayer src={mediaUrl(word.audio.url)} compact label={`Nghe từ ${word.word}`} />}</div>
    <p className="word-meaning">{word.meaning_vi}</p>{word.example && <p className="word-example" lang="en">{word.example}</p>}{place && <span className="unit-number">{place}</span>}
  </li>
}

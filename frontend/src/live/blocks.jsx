import { Fragment } from 'react'
import { BookOpen, Lightbulb, MessageCircle } from 'lucide-react'
import { LiveAudio, LiveImage } from './media'

// Vẽ các khối nội dung của API 8. Loại khối lạ vẫn hiện phần chữ, không làm vỡ trang.
export function Blocks({ blocks, media }) {
  const mediaById = new Map(media.map(item => [item.media_id, item]))
  return <BlockList blocks={blocks} mediaById={mediaById} />
}

// Các hình liền nhau xếp cạnh nhau. Hình nhân vật đứng ngay trước hội thoại thì thu nhỏ để thấy hội thoại;
// hình khác không bị giới hạn chiều cao như vậy, vì học sinh có thể phải nhìn hình để trả lời.
function BlockList({ blocks, mediaById }) {
  const groups = []
  for (const block of blocks) {
    if (block.type === 'IMAGE' && groups.at(-1)?.[0].type === 'IMAGE') groups.at(-1).push(block)
    else groups.push([block])
  }
  return groups.map((group, index) => {
    const items = group.map((block, position) => <Block key={position} block={block} mediaById={mediaById} />)
    const beforeTalk = group[0].type === 'IMAGE' && groups[index + 1]?.[0].type === 'DIALOGUE'
    return beforeTalk || group.length > 1
      ? <div key={index} className={`live-images${beforeTalk ? ' live-images--talk' : ''}`}>{items}</div>
      : <Fragment key={index}>{items}</Fragment>
  })
}

function Title({ children }) {
  return children ? <h3 lang="en">{children}</h3> : null
}

const itemText = item => typeof item === 'string' ? item : [item?.label, item?.text].filter(Boolean).join(' ')

function Lines({ lines }) {
  return <ol className="dialogue-lines live-dialogue" lang="en">{lines.map((line, index) => <li key={index}>
    {line.speaker && <span className="live-speaker">{line.speaker}</span>}<p>{typeof line === 'string' ? line : line.text}</p>
  </li>)}</ol>
}

function ItemList({ items }) {
  // Mục đã có số sẵn ("1. ...") thì không thêm dấu chấm đầu dòng.
  const numbered = items.every(item => /^\d+\.\s/.test(itemText(item)))
  return <ul className={`live-list${numbered ? ' live-list--numbered' : ''}`} lang="en">{items.map((item, index) => <li key={index}>{itemText(item)}</li>)}</ul>
}

function Block({ block, mediaById }) {
  const { type, title, text } = block
  const items = Array.isArray(block.items) ? block.items : []
  const lines = Array.isArray(block.lines) ? block.lines : []
  switch (type) {
    case 'DIALOGUE':
      return <div className="live-block"><Title>{title}</Title><Lines lines={lines} /></div>
    case 'WORD_BANK':
      return <div className="live-block live-word-bank">{title ? <Title>{title}</Title> : <h3>Khung từ</h3>}
        <ul lang="en">{items.map((item, index) => <li key={index}>{itemText(item)}</li>)}</ul></div>
    case 'TABLE':
      return <div className="live-block"><Title>{title}</Title><BlockTable block={block} /></div>
    case 'EXAMPLE':
      return <div className="learning-prompt live-stack"><strong><MessageCircle size={18} aria-hidden="true" /> Ví dụ</strong>
        <Title>{title}</Title>{text && <p className="live-text" lang="en">{text}</p>}{lines.length > 0 && <Lines lines={lines} />}</div>
    case 'REMEMBER':
      return <aside className="lesson-note"><Lightbulb size={20} aria-hidden="true" /><div><strong lang="en">{title || 'Remember!'}</strong>
        {text && <p className="live-text" lang="en">{text}</p>}{items.length > 0 && <ItemList items={items} />}</div></aside>
    case 'IMAGE':
      return <LiveImage media={mediaById.get(block.media_id)} caption={block.caption} />
    case 'CONTEXT_REF':
      return <details className="live-context" open>
        <summary><BookOpen size={18} aria-hidden="true" /> Đọc lại bài trước (không phải làm lại)</summary>
        {block.title && <p className="live-context-title" lang="en">{block.title}</p>}
        <div className="activity-content"><BlockList blocks={Array.isArray(block.blocks) ? block.blocks : []} mediaById={mediaById} /></div>
      </details>
    default: {
      const media = mediaById.get(block.media_id)
      return <div className={type === 'TEXT' ? 'reading-passage' : 'live-block'}><Title>{title}</Title>
        {text && <p className="live-text" lang="en">{text}</p>}
        {lines.length > 0 && <Lines lines={lines} />}
        {items.length > 0 && <ItemList items={items} />}
        {media && (media.media_type === 'AUDIO' ? <LiveAudio audio={media} /> : <LiveImage media={media} caption={block.caption} />)}
      </div>
    }
  }
}

function BlockTable({ block }) {
  const headers = Array.isArray(block.headers) ? block.headers : []
  const rows = Array.isArray(block.rows) ? block.rows.filter(Array.isArray) : []
  // Bảng rộng hơn màn hình thì cuộn trong khung; tabIndex để cuộn được bằng bàn phím.
  return <div className="live-table" role="region" aria-label={block.title || 'Bảng của bài'} tabIndex={0}>
    <table lang="en">
      {headers.length > 0 && <thead><tr>{headers.map((cell, index) => <th scope="col" key={index}>{itemText(cell)}</th>)}</tr></thead>}
      <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column}>{itemText(cell)}</td>)}</tr>)}</tbody>
    </table>
  </div>
}

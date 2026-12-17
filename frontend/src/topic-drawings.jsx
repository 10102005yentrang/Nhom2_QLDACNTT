export function TopicDrawing({ art }) {
  if (art === 'map') return <>
    <path d="m120 52 26-10 30 10 24-9v44l-25 10-29-11-26 10z" fill="currentColor" opacity=".32" /><path d="m146 42 30 10v45l-30-11z" fill="#fff" opacity=".55" />
    <path d="M126 76c19-17 24 11 44 0l19-15" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="3 5" strokeLinecap="round" />
    <path d="M145 48a15 15 0 1 1 30 0c0 9-15 23-15 23s-15-14-15-23Z" fill="currentColor" /><circle cx="160" cy="48" r="5" fill="#fff" />
  </>
  if (art === 'mountain') return <>
    <circle cx="183" cy="42" r="12" fill="#ffd47d" /><path d="m115 83 24-36 26 36 21-32 20 32z" fill="currentColor" opacity=".42" />
    <path d="m129 86 30-47 31 47z" fill="currentColor" /><path d="m148 56 11-17 12 18-7-3-5 4-5-4z" fill="#fff" opacity=".9" />
    <path d="M113 87q23-7 48 0t46 0M124 95q14-4 27 0m15 0q14-4 28 0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity=".65" />
  </>
  if (art === 'flower') return <>
    <path d="M134 33h52m-26-13v13m0 55v13m-4-7v9m8-9v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M129 59c0-16 13-25 31-25s31 9 31 25-13 27-31 27-31-11-31-27Z" fill="#ea8870" /><ellipse cx="160" cy="60" rx="16" ry="26" fill="#ffb581" />
    <path d="M142 39q-12 21 0 40m36-40q12 21 0 40M143 34h34m-34 53h34" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    <path d="m160 48 3 8 8 4-8 3-3 8-3-8-8-3 8-4Z" fill="#fff2c7" />
  </>
  if (art === 'tv') return <>
    <path d="m148 26 13 15 12-15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /><rect x="123" y="39" width="75" height="49" rx="9" fill="currentColor" />
    <rect x="129" y="45" width="52" height="36" rx="6" fill="#fff" opacity=".9" /><path d="m150 54 15 9-15 9z" fill="#a98bf1" />
    <path d="M137 88v6m46-6v6" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><circle cx="189" cy="54" r="3" fill="#fff" /><circle cx="189" cy="64" r="3" fill="#e8dcff" />
  </>
  if (art === 'trophy') return <>
    <path d="M139 45h-15v7c0 12 7 17 23 17m34-24h15v7c0 12-7 17-23 17" fill="none" stroke="currentColor" strokeWidth="3" />
    <path d="M138 39h44v15c0 12-7 22-19 24v11h14v6h-34v-6h14V78c-12-2-19-12-19-24z" fill="#f4ae55" />
    <path d="m160 47 3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-5 7-1z" fill="#fff6dc" /><circle cx="204" cy="83" r="10" fill="#fff" /><path d="m204 79 4 3-2 5h-5l-2-5z" fill="currentColor" opacity=".7" />
  </>
  if (art === 'city') return <>
    <path d="M115 92h91" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity=".5" />
    <path d="M123 63h22v29h-22zm47-8h25v37h-25z" fill="currentColor" opacity=".46" /><path d="M149 39h20v53h-20zm4-5 6-9 6 9z" fill="currentColor" />
    <path d="M148 38h22m8 27h3m5 0h3m-11 9h3m5 0h3m-59 0h7m-7 8h7m19-14h6m-6 10h6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" /><circle cx="159" cy="50" r="5" fill="#fff" /><path d="M159 47v3l2 1" stroke="currentColor" strokeWidth="1.3" fill="none" />
  </>
  if (art === 'future') return <>
    <ellipse cx="160" cy="91" rx="43" ry="7" fill="currentColor" opacity=".22" /><path d="M119 74h82l-12 12h-58z" fill="currentColor" opacity=".58" />
    <path d="M135 54c0-12 11-17 25-17s25 5 25 17v20h-50z" fill="#fff" /><path d="M135 54c0-12 11-17 25-17s25 5 25 17v6h-50z" fill="currentColor" />
    <path d="M141 53h38m-20-12v16" stroke="#fff" strokeWidth="2" opacity=".75" /><path d="M159 74V64h9v10m-26-9h12v5h-12zm31 0h7v5h-7z" fill="currentColor" opacity=".55" />
    <path d="M123 70v-7m-4 3h8m67-29v-9m-4 4h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </>
  if (art === 'leaf') return <>
    <circle cx="157" cy="63" r="34" fill="currentColor" opacity=".24" /><path d="M127 55c13-6 6-17 21-24l6 11-9 11 5 10-12 6-9-5m42 30-6-12 7-7-6-11 14-9 10 7c0 13-8 25-19 32Z" fill="currentColor" opacity=".53" />
    <path d="M159 82c-1-24 13-39 42-40-4 30-21 41-42 40Z" fill="currentColor" /><path d="M153 91q16-23 35-35" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </>
  if (art === 'bot') return <>
    <path d="M160 31v13M124 56v16m72-16v16" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><circle cx="160" cy="28" r="5" fill="#ffc874" />
    <rect x="130" y="42" width="60" height="43" rx="13" fill="currentColor" /><rect x="136" y="49" width="48" height="27" rx="9" fill="#fff" /><circle cx="151" cy="61" r="3.4" fill="currentColor" /><circle cx="169" cy="61" r="3.4" fill="currentColor" />
    <path d="M155 68q5 5 10 0m-23 24h36" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </>
  return null
}

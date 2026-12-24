import { createContext, useContext, useEffect } from 'react'

// Tiêu đề tab và đường dẫn đầu trang, do từng trang tự khai báo.
export function usePageTitle(title) {
  useEffect(() => {
    if (title) document.title = `${title} – English 6`
  }, [title])
}

export const CrumbContext = createContext(() => {})

// crumbs: [{ label, to? }], không gồm mục đầu "Không gian học tập".
export function usePage(title, crumbs) {
  const setCrumbs = useContext(CrumbContext)
  usePageTitle(title)
  const key = JSON.stringify(crumbs)
  useEffect(() => setCrumbs(JSON.parse(key)), [key, setCrumbs])
}

import { useEffect } from 'react'

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = `${title} | 혜택바로 운영자`
  }, [title])
}

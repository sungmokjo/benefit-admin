export default function Pagination({ page, meta, onChange }) {
  const total = meta?.totalPages ?? 0
  if (total <= 1 && page === 0) return null
  return (
    <nav className="pagination" aria-label="페이지 이동">
      {/* disabled는 포커스를 잃게 해서 aria-disabled를 씁니다. */}
      <button type="button" className="button" aria-disabled={page <= 0} onClick={() => page > 0 && onChange(page - 1)}>이전</button>
      <span>{page + 1} / {Math.max(total, 1)}</span>
      <button type="button" className="button" aria-disabled={page + 1 >= total} onClick={() => page + 1 < total && onChange(page + 1)}>다음</button>
    </nav>
  )
}

import { findInPages } from '../api/adminApi.js'
import { ApiError } from '../api/errors.js'
import useQuery from './useQuery.js'

// 상세 조회 API가 없는 화면: 목록에서 항목 하나를 찾고, 없으면 404로 다룹니다.
export default function useFoundItem(key, list, matches) {
  return useQuery(key, async () => {
    const data = await findInPages(list, matches)
    if (!data) throw new ApiError('목록에서 찾지 못했어요.', { status: 404, code: 'NOT_FOUND' })
    return { data }
  })
}

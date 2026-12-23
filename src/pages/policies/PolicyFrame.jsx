import { policyApi } from '../../api/adminApi.js'
import LinkTabs from '../../components/LinkTabs.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import QueryState from '../../components/QueryState.jsx'
import useQuery from '../../hooks/useQuery.js'

export default function PolicyFrame({ policyId, current, children }) {
  const query = useQuery(`policy:${policyId}`, () => policyApi.detail(policyId))
  const name = query.data?.card?.name ?? `정책 ${policyId}`

  return (
    <>
      <PageHeader title={name} crumbs={[{ label: '서류·신청 절차', to: '/policies' }, { label: name }]} />
      <LinkTabs label="정책 정보" current={current} tabs={[
        { value: 'documents', label: '필요 서류', to: `/policies/${policyId}/documents` },
        { value: 'steps', label: '신청 절차', to: `/policies/${policyId}/application-steps` },
      ]} />
      <QueryState query={query} label="정책" notFound="정책을 찾을 수 없어요">{children}</QueryState>
    </>
  )
}

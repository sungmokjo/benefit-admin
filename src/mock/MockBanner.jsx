import { useState } from 'react'
import { SCENARIOS } from './mockData.js'
import { SCENARIO_KEY, SESSION_KEY } from './mockFetch.js'

export default function MockBanner() {
  const [scenario, setScenario] = useState(() => window.sessionStorage.getItem(SCENARIO_KEY) ?? SCENARIOS[0].value)

  function handleChange(event) {
    window.sessionStorage.setItem(SCENARIO_KEY, event.target.value)
    setScenario(event.target.value)
  }

  return (
    <div className="mock-banner">
      예시 모드 · 실제 데이터가 아니에요 ·{' '}
      <label>
        다음 로그인{' '}
        <select value={scenario} onChange={handleChange}>
          {SCENARIOS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>{' '}
      <button type="button" onClick={() => window.sessionStorage.removeItem(SESSION_KEY)}>세션 만료시키기</button>
    </div>
  )
}

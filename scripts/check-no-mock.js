// 배포 빌드(dist)에 예시 모드 코드·데이터가 섞이지 않았는지 확인합니다. 하나라도 있으면 빌드를 실패시킵니다.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const DIST = fileURLToPath(new URL('../dist', import.meta.url))
const MARKERS = ['HB_ADMIN_MOCK_FIXTURE', '예시 모드', 'createMockFetch']

const files = readdirSync(DIST, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
const found = []
for (const entry of files) {
  const file = path.join(entry.parentPath, entry.name)
  const text = readFileSync(file, 'utf8')
  for (const marker of MARKERS) {
    if (text.includes(marker)) found.push(`${path.relative(DIST, file)}: ${marker}`)
  }
}

if (found.length) {
  console.error(`dist에 예시 모드 표식이 있습니다.\n${found.join('\n')}`)
  process.exit(1)
}
console.log(`예시 모드 표식 없음 (${files.length}개 파일 검사)`)

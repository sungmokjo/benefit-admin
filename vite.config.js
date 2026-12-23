import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { DEV_API_TARGET } = loadEnv(mode, process.cwd(), 'DEV_API_')

  return {
    plugins: [react()],
    server: {
      // 사용자 사이트(Vite 기본 포트)와 같이 띄울 수 있게 다르게 둡니다. Windows 예약 범위에 걸리면 `-- --port`로 바꿉니다.
      port: 5300,
      // 등록한 redirect URI의 포트가 바뀌지 않게, 포트가 쓰이는 중이면 다른 포트로 넘어가지 않습니다.
      strictPort: true,
      // 백엔드가 CORS를 허용하지 않아, 개발 서버가 /api 요청을 대신 전달합니다.
      proxy: DEV_API_TARGET
        ? { '/api': { target: DEV_API_TARGET, changeOrigin: true } }
        : undefined,
    },
  }
})

// [가정] 노션 인증 명세(API-096~099)에는 경로와 필드명이 없어 아래처럼 가정했습니다.
// 백엔드가 확정하면 이 파일만 고치면 됩니다.
export const AUTH_PATHS = {
  login: '/admin/auth/login', // API-096
  otpSetup: '/admin/auth/otp/setup', // API-097
  otpVerify: '/admin/auth/otp/verify', // API-098
  refresh: '/admin/auth/token/refresh', // API-099
  logout: '/admin/auth/logout',
}

export const AUTH_FIELDS = {
  mfaToken: 'mfaToken', // 로그인 응답·OTP 요청
  otpSetupRequired: 'otpSetupRequired', // 로그인 응답: 첫 로그인 또는 OTP 초기화
  otpSecret: 'secret', // OTP 등록 응답
  otpUri: 'otpauthUri', // OTP 등록 응답
  otpCode: 'code', // OTP 확인 요청
  accessToken: 'accessToken', // OTP 확인·재발급 응답
}

// mfaToken 유효 시간(명세: 5분, 1회용)
export const MFA_TTL_SECONDS = 5 * 60

export const config = {
  API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002',
  WS_URL: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080',
} as const;
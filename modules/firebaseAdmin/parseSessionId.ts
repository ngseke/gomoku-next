import { headers } from 'next/headers'

export async function getSessionId () {
  const sessionId = (await headers()).get('X-Session-Id')

  return sessionId
}

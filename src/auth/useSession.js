import { useSyncExternalStore } from 'react'
import { session } from './session.js'

export default function useSession() {
  return useSyncExternalStore(session.subscribe, session.getState)
}

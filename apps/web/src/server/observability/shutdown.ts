import { closeAppDbPool } from '../db/client'
import { writeStructuredLog } from './logger'

let shutdownRegistered = false
let shuttingDown = false

async function handleSignal(signal: string): Promise<void> {
  if (shuttingDown) return
  shuttingDown = true
  writeStructuredLog('info', 'server.shutdown.start', { signal })
  try {
    await closeAppDbPool()
    writeStructuredLog('info', 'server.shutdown.complete', { signal })
  } catch (error) {
    writeStructuredLog('error', 'server.shutdown.error', {
      signal,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}

export function ensureGracefulShutdownHooks(): void {
  if (shutdownRegistered || typeof process === 'undefined' || !process.on) {
    return
  }
  shutdownRegistered = true
  process.once('SIGTERM', () => {
    void handleSignal('SIGTERM')
  })
  process.once('SIGINT', () => {
    void handleSignal('SIGINT')
  })
}

export function isServerShuttingDown(): boolean {
  return shuttingDown
}

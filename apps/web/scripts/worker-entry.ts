import { startOutboxWorkerDaemon } from '../src/server/notifications/worker-runner'

const runOnceOnly = process.argv.includes('--once')

async function main() {
  const controller = await startOutboxWorkerDaemon(
    runOnceOnly ? { healthPort: -1, skipSignalHandlers: true } : {},
  )

  if (runOnceOnly) {
    const state = controller.getState()
    console.log(
      JSON.stringify({
        ok: true,
        mode: 'once',
        workerId: state.workerId,
        claimedTotal: state.claimedTotal,
        sentTotal: state.sentTotal,
        retriedTotal: state.retriedTotal,
        deadLetteredTotal: state.deadLetteredTotal,
      }),
    )
    await controller.stop('once_completed')
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
})

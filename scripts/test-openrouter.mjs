import { ConnectivityError, OPENROUTER_TEST_URL, connectivityRequest, readOpenRouterKey, testOpenRouterConnectivity } from '../server/openrouterConnectivity.ts'

const args = process.argv.slice(2)
if (args.some(arg => !['--send', '--help'].includes(arg))) {
  console.error('Usage: pnpm test:openrouter [--send]. Default is an offline dry run.'); process.exitCode = 1
} else if (args.includes('--help')) {
  console.log('Paste your key into ignored server/.env. pnpm test:openrouter prints an offline dry run; pnpm test:openrouter --send explicitly sends one free-only synthetic probe. The application remains on the Mock API.')
} else if (!args.includes('--send')) {
  console.log(JSON.stringify({ mode: 'dry-run', networkRequests: 0, url: OPENROUTER_TEST_URL, method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer [REDACTED]' }, body: connectivityRequest(), expectedReply: 'OPENROUTER_OK' }, null, 2))
} else {
  try { console.log(JSON.stringify({ mode: 'live-connectivity-test', ...await testOpenRouterConnectivity(readOpenRouterKey()) }, null, 2)) }
  catch (error) { console.error(error instanceof ConnectivityError ? error.message : 'Connectivity test failed. Credentials, raw responses, and stack traces are not logged.'); process.exitCode = 1 }
}

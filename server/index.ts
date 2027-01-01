import { createApiServer } from './api.ts'
import { parseAIConfig, readServerEnvironment } from './aiConfig.ts'
import { selectAIProvider } from './providers.ts'

const port = Number(process.env.API_PORT ?? 3001)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('API_PORT must be a valid port.')
const config = parseAIConfig(readServerEnvironment())
const provider = selectAIProvider(config)
const server = createApiServer(provider.service, { development: process.env.NODE_ENV !== 'production', status: provider.status })
server.requestTimeout = config.timeoutMs
server.listen(port, '127.0.0.1', () => console.log('API (' + provider.status.provider + ', ' + provider.status.readiness + ') listening at http://127.0.0.1:' + port))
server.on('error', () => { console.error('API could not start. Check API_PORT and whether the port is already in use.'); process.exitCode = 1 })
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => server.close())

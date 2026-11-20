import { createApiServer } from './api.ts'

const port = Number(process.env.API_PORT ?? 3001)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('API_PORT must be a valid port.')
const server = createApiServer()
server.requestTimeout = 90_000
server.listen(port, '127.0.0.1', () => console.log('Mock API listening at http://127.0.0.1:' + port))
server.on('error', () => { console.error('Mock API could not start. Check API_PORT and whether the port is already in use.'); process.exitCode = 1 })
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => server.close())

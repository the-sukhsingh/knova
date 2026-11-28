#!/usr/bin/env node
// Starts the Vite dev server with simulated traffic (KNOVA_SIMULATION=1).
//   node scripts/dev-sim.mjs            serve until Ctrl+C
//   import { startSimServer } from ...  used by the demo-video capture script
import { createServer } from 'vite'
import { pathToFileURL } from 'node:url'

export async function startSimServer({ port = 3100, root = process.cwd() } = {}) {
  process.env.KNOVA_SIMULATION = '1'
  process.env.VITE_HIDE_DEVTOOLS = '1'
  const server = await createServer({ root, configFile: `${root}/vite.config.ts`, server: { port, strictPort: true }, logLevel: 'warn' })
  await server.listen()
  return { server, url: `http://localhost:${port}` }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await startSimServer({ port: Number(process.env.PORT) || 3100 })
  console.log(`Knova (simulated traffic) on ${url}`)
}

import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PREVIEW = process.argv.includes('--preview')
const children = []
let stopping = false

function run(name, args) {
  const child = spawn(process.execPath, args, { cwd: ROOT, stdio: 'inherit' })
  child.on('exit', (code) => {
    if (stopping) return
    if (code && code !== 0) console.error(`[${name}] exited with code ${code}`)
    shutdown()
  })
  children.push(child)
  return child
}

function shutdown() {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM')
  }
  setTimeout(() => process.exit(0), 300)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

run('api', [path.join(ROOT, 'server/index.mjs')])
run('vite', [
  path.join(ROOT, 'node_modules/vite/bin/vite.js'),
  ...(PREVIEW ? ['preview'] : []),
  '--port',
  '4173',
  '--strictPort',
])

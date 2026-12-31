import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'

function loadEnv() {
  if (!fs.existsSync('.env')) return
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (m && !(m[1] in process.env)) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
    }
  }
}

function openBrowser(url) {
  let cmd
  let args
  if (process.platform === 'win32') {
    cmd = 'cmd'
    args = ['/c', 'start', '', url]
  } else if (process.platform === 'darwin') {
    cmd = 'open'
    args = [url]
  } else {
    cmd = 'xdg-open'
    args = [url]
  }

  const opener = spawn(cmd, args, {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  })
  opener.on('error', () => {
    console.log(`Open this URL manually: ${url}`)
  })
  opener.unref()
}

function waitForServer(url, onReady, timeoutMs = 20_000) {
  const startedAt = Date.now()
  const probe = () => {
    const req = http.get(url, (res) => {
      res.resume()
      onReady()
    })
    req.on('error', () => {
      if (Date.now() - startedAt < timeoutMs) {
        setTimeout(probe, 300)
      }
    })
    req.setTimeout(1000, () => {
      req.destroy()
      if (Date.now() - startedAt < timeoutMs) {
        setTimeout(probe, 300)
      }
    })
  }
  probe()
}

loadEnv()

const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1')
const browserHost = host === '0.0.0.0' || host === '::' ? '127.0.0.1' : host
const url = `http://${browserHost}:${port}`
const isHeadless = Boolean(process.env.RENDER || process.env.CI || process.env.NODE_ENV === 'production')

let opened = false

function runServer(useNodeFallback = false) {
  const cmd = useNodeFallback ? process.execPath : 'nodemon'
  const child = spawn(cmd, ['server.mjs'], {
    stdio: 'inherit',
    shell: !useNodeFallback && process.platform === 'win32'
  })

  if (!isHeadless) {
    waitForServer(url, () => {
      if (opened) return
      opened = true
      console.log(`Opening browser at ${url} ...`)
      openBrowser(url)
    })
  }

  child.on('exit', (code, signal) => {
    if (signal) process.kill(process.pid, signal)
    process.exit(code ?? 0)
  })

  child.on('error', (err) => {
    if (!useNodeFallback && err.code === 'ENOENT') {
      console.log('nodemon not found — falling back to node server.mjs')
      runServer(true)
      return
    }
    console.error('Failed to start server:', err.message)
    process.exit(1)
  })

  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
      if (!child.killed) child.kill(sig)
    })
  }
}

runServer(isHeadless)

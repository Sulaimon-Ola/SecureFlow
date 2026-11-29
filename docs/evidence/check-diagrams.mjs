import { readFile } from 'node:fs/promises'
import { JSDOM } from 'jsdom'

const { window } = new JSDOM('')
globalThis.window = window
globalThis.document = window.document
const { default: mermaid } = await import('mermaid')
mermaid.initialize({ startOnLoad: false })

for (const path of process.argv.slice(2)) {
  const result = await mermaid.parse(await readFile(path, 'utf8'))
  if (result.diagramType !== 'flowchart-v2') {
    throw new Error(`Unexpected diagram type for ${path}`)
  }
  console.log(`PASS ${path} (${result.diagramType})`)
}

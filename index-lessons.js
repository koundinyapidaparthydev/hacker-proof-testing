// Optional maintainer step, independent of the server and its data directory.
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { Tokenizer } from '@huggingface/tokenizers'
import * as ort from 'onnxruntime-web'
import { assets } from './assets.js'
import { checklist } from './review.js'

const revision = '751bff37182d3f1213fa05d7196b954e230abad9'
async function download(name, digest) {
  const response = await fetch(`https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/${revision}/${name}`,
    { signal: AbortSignal.timeout(60000) })
  if (!response.ok) throw Error(`Model download failed: ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(bytes).digest('hex') !== digest) throw Error(`Model checksum mismatch: ${name}`)
  return name.endsWith('.json') ? JSON.parse(bytes.toString()) : bytes
}
const [vocab, config, weights] = await Promise.all([
  download('tokenizer.json', 'da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0'),
  download('tokenizer_config.json', '9261e7d79b44c8195c1cada2b453e55b00aeb81e907a6664974b4d7776172ab3'),
  download('onnx/model_quantized.onnx', 'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1'),
])
const tokenizer = new Tokenizer(vocab, config)
ort.env.wasm.numThreads = 1
const model = await ort.InferenceSession.create(weights, { executionProviders: ['wasm'] })

async function embed(text) {
  const ids = tokenizer.encode(text).ids
  const tensor = values => new ort.Tensor('int64', BigInt64Array.from(values, BigInt), [1, ids.length])
  const result = await model.run({
    input_ids: tensor(ids), attention_mask: tensor(ids.map(() => 1)), token_type_ids: tensor(ids.map(() => 0)),
  })
  const output = result[model.outputNames[0]]
  // Mean pooling followed by normalization, one unpadded input at a time.
  const vector = new Float64Array(output.dims[2])
  for (let i = 0; i < output.data.length; i++) vector[i % vector.length] += output.data[i]
  const length = Math.hypot(...vector)
  if (!length) throw Error('Invalid embedding')
  return vector.map(x => x / length)
}
const lessons = []
for (const chapter of ['apis', 'embedded', 'iot', 'machinery', 'mobile-apps', 'servers', 'web-apps', 'wifi-internet']) {
  const body = await readFile(new URL(`./incident-library/${chapter}.md`, import.meta.url), 'utf8')
  for (const section of body.split(/^### /m).slice(1)) {
    const title = section.split('\n')[0].trim()
    const review = section.match(/\*\*Review:\*\*\s+(.+?)\s*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/)
    if (!review) throw Error(`Missing review: ${chapter}, ${title}`)
    const [, check, citation, url] = review
    lessons.push({ chapter, title, check, citation, url, vector: await embed(`${title} ${check}`) })
  }
}
const index = {}
for (const type of Object.keys(assets)) {
  for (const control of checklist({ type })) {
    const vector = await embed(`${control.title}. ${control.question} ${control.evidence}`)
    const score = lesson => vector.reduce((sum, v, i) => sum + v * lesson.vector[i], 0)
    const best = lessons.map(lesson => ({ lesson, score: score(lesson) })).sort((a, b) => b.score - a.score)[0]
    const { vector: ignored, ...source } = best.lesson
    index[control.id] = source
    console.log(control.id, best.score.toFixed(2), source.chapter, source.title)
  }
}
await model.release()
await writeFile(new URL('./lesson-index.json', import.meta.url), JSON.stringify(index, null, 2) + '\n')
console.log(`${lessons.length} library lessons matched to ${Object.keys(index).length} controls.`)

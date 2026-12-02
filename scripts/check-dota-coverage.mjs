// Reuse the calculator's actual signature functions before promoting archived data.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = new URL('../', import.meta.url)
const readJSON = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'))
const loadFunction = async path => {
  const source = await readFile(new URL(path, root), 'utf8')
  const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: true } })
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`)
}
const [snapshot, heroes, items, heroModule, itemModule, { reviewedFingerprint }] = await Promise.all([
  readJSON('src/data/dota.json'), readJSON('src/features/dota/heroCoverage.json'),
  readJSON('src/features/dota/coverage.json'), loadFunction('src/features/dota/heroCoverage.ts'),
  loadFunction('src/features/dota/itemCoverage.ts'),
  loadFunction('src/features/dota/reviewedFingerprint.ts'),
])
const keys = process.argv.slice(2)
if (!keys.length) throw new Error('Provide explicit hero keys to verify.')
for (const key of keys) {
  const hero = snapshot.heroes.find(h => h.key === key)
  if (!hero || heroModule.heroEffectSignature(hero) !== reviewedFingerprint(heroes.heroes, heroes.patches, key, snapshot.patch)) throw new Error(`${key}: current hero formula fingerprint has not been reviewed`)
}
for (const item of snapshot.items) {
  if (snapshot.maintenance?.issues.some(issue => issue.scope === 'item' && issue.key === item.key && issue.status === 'limited')) continue
  if (itemModule.effectSignature(item) !== reviewedFingerprint(items.items, items.patches, item.key, snapshot.patch)) throw new Error(`${item.key}: current item formula fingerprint has not been reviewed`)
}
process.stdout.write(`Verified current formula fingerprints for ${keys.join(', ')} and the item catalog in ${fileURLToPath(root)}\n`)

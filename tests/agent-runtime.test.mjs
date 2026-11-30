import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

function loadRuntime() {
  const source = readFileSync(new URL('../src/lib/agentRuntime.ts', import.meta.url), 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText

  class FakeAgentError extends Error {
    constructor(status, message) {
      super(message)
      this.status = status
    }
  }

  const context = vm.createContext({
    exports: {},
    setTimeout,
    require: (id) => {
      if (id === './agent') {
        return {
          AgentError: FakeAgentError,
          trimWire: (wire) => wire,
          sanitizeWireForServer: (wire) => wire,
          agentCall: async () => null,
          legacyChat: async () => 'legacy',
          synthesizeReplyFromWire: async () => 'synthesized',
        }
      }
      if (id === './agentTools') {
        return {
          executeTool: async () => ({ ok: true, summary: 'ok' }),
          isParallelSafeTool: (name) => name !== 'open_project',
        }
      }
      throw new Error(`Unexpected require: ${id}`)
    },
  })
  vm.runInContext(compiled, context)
  return context.exports
}

const { runAgentTurn } = loadRuntime()

test('final round never executes leaked tool calls and falls back cleanly to synthesis', async () => {
  let toolExecutions = 0
  let synthesisCalls = 0
  const allowToolsSeen = []

  const result = await runAgentTurn(
    [],
    '翻一下仓库源码',
    { onWire: () => {} },
    {
      delayMs: 0,
      callAgent: async ({ allowTools }) => {
        allowToolsSeen.push(allowTools)
        return {
          narration: '继续翻代码',
          tool_calls: [{ id: `c-${allowToolsSeen.length}`, name: 'list_repo_files', arguments: `{"repo":"aidr","filter":"s${allowToolsSeen.length}"}` }],
          reply: null,
          remaining: 10,
        }
      },
      runTool: async () => {
        toolExecutions += 1
        return { ok: true, summary: 'aidr: 362 files' }
      },
      synthesize: async () => {
        synthesisCalls += 1
        return '已基于真实仓库源码完成总结。'
      },
    },
  )

  assert.equal(allowToolsSeen.at(-1), false)
  assert.equal(toolExecutions, 6)
  assert.equal(synthesisCalls, 1)
  assert.equal(result.reply, '已基于真实仓库源码完成总结。')
})

test('onNavigate fires when open_project succeeds so UI can hand off to the drawer', async () => {
  const navigated = []
  let round = 0
  const result = await runAgentTurn(
    [],
    '打开 Squabble',
    {
      onWire: () => {},
      onNavigate: (tool) => navigated.push(tool),
    },
    {
      delayMs: 0,
      callAgent: async () => {
        round += 1
        if (round === 1) {
          return {
            narration: '带你去看看',
            tool_calls: [{ id: 'nav-1', name: 'open_project', arguments: '{"slug":"squabble"}' }],
            reply: null,
            remaining: 10,
          }
        }
        return { narration: null, tool_calls: null, reply: '已经为你打开 Squabble 页面。', remaining: 9 }
      },
      runTool: async () => ({ ok: true, summary: '→ /projects/squabble' }),
    },
  )

  assert.deepEqual(navigated, ['open_project'])
  assert.equal(result.reply, '已经为你打开 Squabble 页面。')
})

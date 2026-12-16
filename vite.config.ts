import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'github-pages-project-routes',
      closeBundle() {
        const output = join(process.cwd(), 'dist')
        const entry = join(output, 'index.html')

        for (const path of [
          'projects',
          'evolution',
          'blog',
          'resume',
          'projects/aidr',
          'projects/squabble',
          'projects/daily-portfolio',
          'projects/agent-interview',
          'projects/interviewbuddy',
          'projects/careerpilot',
          'projects/next-quest',
          'blog/squabble-from-debate-to-silence',
          'blog/rebuilding-squabble-for-daily-use',
          'blog/zero-backdoors-aidr-on-kubernetes',
          'blog/careerpilot-streaming-polish',
          'blog/squabble-financial-rag',
          'blog/careerpilot-auto-routing',
          'blog/careerpilot-agent-workspace',
          'blog/careerpilot-product-redesign',
          'blog/careerpilot-llm-as-a-judge-calibration',
          'blog/careerpilot-reliability-outbox-and-security-defense',
          'blog/careerpilot-industrial-hybrid-rag-v2',
          'blog/careerpilot-why-no-langchain-agent-harness',
          'blog/careerpilot-rsi-self-improvement-flywheel',
          'blog/careerpilot-bounded-react-hitl-trajectory',
          'blog/careerpilot-hybrid-routing-and-semantic-workflow',
          'blog/careerpilot-three-tier-memory-and-long-context',
          'blog/careerpilot-token-economics-prefix-cache-ttft',
          'blog/careerpilot-otel-genai-observability-and-dev-lens',
          'blog/careerpilot-chat19-harness-postmortem',
          'blog/interviewbuddy-rag-v3-ablation-and-production-architecture',
          'blog/aidr-trace-dataset-11-rules-and-small-model-eval',
        ]) {
          const route = join(output, path)
          mkdirSync(route, { recursive: true })
          copyFileSync(entry, join(route, 'index.html'))
        }

        copyFileSync(entry, join(output, '404.html'))
      },
    },
  ],
  base: '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/scheduler/') ||
            id.includes('node_modules/react-router')
          ) {
            return 'vendor-react'
          }
        },
      },
    },
  },
})

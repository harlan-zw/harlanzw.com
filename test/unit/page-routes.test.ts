import type { NuxtPage } from '@nuxt/schema'
import type { RouteRecordRaw } from 'vue-router'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildNuxt, loadNuxt } from 'nuxt/kit'
import { beforeAll, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

const rootDir = fileURLToPath(new URL('../..', import.meta.url))
const contentDir = join(rootDir, 'content')

// The numeric prefix sets order and is not part of the URL.
function toContentPath(file: string): string {
  const segments = relative(contentDir, file)
    .replace(/\.md$/, '')
    .split('/')
    .map(segment => segment.replace(/^\d+\./, ''))
    .filter(segment => segment !== 'index')
  return `/${segments.join('/')}`
}

function toRouteRecords(pages: NuxtPage[]): RouteRecordRaw[] {
  return pages.map(page => ({
    path: page.path,
    component: {},
    children: toRouteRecords(page.children ?? []),
  }))
}

async function resolveAppPages(): Promise<NuxtPage[]> {
  const buildDir = await mkdtemp(join(tmpdir(), 'harlanzw-pages-'))
  let pages: NuxtPage[] = []
  const nuxt = await loadNuxt({
    cwd: rootDir,
    // No config file: only the pages scan runs, without the site's modules.
    configFile: join(buildDir, 'nuxt.config.ts'),
    overrides: {
      rootDir,
      srcDir: join(rootDir, 'app'),
      buildDir,
      dev: false,
      _prepare: true,
      hooks: {
        'pages:resolved': (resolved) => {
          pages = resolved
        },
      },
    },
  })
  try {
    await buildNuxt(nuxt)
  }
  finally {
    await nuxt.close()
    await rm(buildDir, { recursive: true, force: true })
  }
  return pages
}

describe('page routes', () => {
  let router: ReturnType<typeof createRouter>

  beforeAll(async () => {
    router = createRouter({ history: createMemoryHistory(), routes: toRouteRecords(await resolveAppPages()) })
  }, 60_000)

  it('gives every content document a page', async () => {
    const files = (await readdir(contentDir, { recursive: true }))
      .filter(file => file.endsWith('.md'))
      .map(file => toContentPath(join(contentDir, file)))

    expect(files.length).toBeGreaterThan(0)
    expect(files.filter(path => router.resolve(path).matched.length === 0)).toEqual([])
  })

  // A root catch-all page turns off `experimental.early404` (NUXT_B4019).
  it.each(['/missing/page', '/a/b/c'])('matches no page for %s, so early404 can answer it', (path) => {
    expect(router.resolve(path).matched).toEqual([])
  })
})

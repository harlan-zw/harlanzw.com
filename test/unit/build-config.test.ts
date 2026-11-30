import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Renderer } from '@takumi-rs/core'
import { build, createNitro, startPreview } from 'nitro/builder'
import { loadNuxt, loadNuxtConfig } from 'nuxt/kit'
import { describe, expect, it, vi } from 'vitest'

const rootDir = fileURLToPath(new URL('../..', import.meta.url))

describe('build configuration', () => {
  it('provides the authored OG font for normal and bold text', async () => {
    const config = await loadNuxtConfig({ cwd: rootDir })
    const buildDir = await mkdtemp(join(tmpdir(), 'harlanzw-og-fonts-'))
    const nuxt = await loadNuxt({
      cwd: rootDir,
      configFile: join(buildDir, 'nuxt.config.ts'),
      overrides: {
        rootDir,
        srcDir: join(rootDir, 'app'),
        buildDir,
        dev: false,
        modules: ['@nuxt/fonts', 'nuxt-og-image'],
        fonts: config.fonts,
        ogImage: config.ogImage,
        css: [join(rootDir, 'app/assets/css/main.css')],
        nitro: { preset: 'node-server' },
      },
    })
    try {
      await nuxt.callHook('components:extend', [{
        pascalName: 'OgImageDefaultTakumi',
        kebabName: 'og-image-default-takumi',
        shortPath: 'app/components/OgImage/Default.takumi.vue',
        filePath: join(rootDir, 'app/components/OgImage/Default.takumi.vue'),
        mode: 'server',
        export: 'default',
        chunkName: 'og-image-default',
        prefetch: false,
        preload: false,
      }])
      const template = nuxt.options.build.templates.find(template => typeof template !== 'string' && template.filename === 'nuxt-fonts-global.css')
      if (!template || typeof template === 'string' || !template.getContents)
        throw new Error('Nuxt Fonts did not register its global CSS template')
      await template.getContents({} as Parameters<typeof template.getContents>[0])
      const generateFonts = nuxt.options.nitro.virtual?.['#og-image/fonts']
      if (typeof generateFonts !== 'function')
        throw new Error('OG Image did not register its font loader')
      const source = await generateFonts()
      const { getFonts } = await import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
      const fonts: Array<{ family: string, src: string, weight: number, style: string }> = getFonts()
      expect(fonts).toContainEqual(expect.objectContaining({ family: 'Overused Grotesk', style: 'normal' }))
      const renderer = new Renderer()
      for (const font of fonts.filter(font => font.family === 'Overused Grotesk')) {
        await renderer.registerFont({
          name: font.family,
          // Load the real font fixture into the renderer.
          // eslint-disable-next-line harlanzw/no-test-file-reads
          data: await readFile(join(rootDir, 'public', font.src)),
          weight: font.weight,
          style: font.style,
        })
      }
      const warning = vi.spyOn(console, 'warn')
      try {
        for (const fontWeight of [400, 700]) {
          await renderer.render({
            type: 'text',
            text: 'Harlan Wilton',
            style: { fontFamily: 'Overused Grotesk', fontWeight },
          }, { width: 600, height: 100 })
        }
        expect(warning).not.toHaveBeenCalledWith(expect.stringContaining('No font provides the family'))
      }
      finally {
        warning.mockRestore()
      }
    }
    finally {
      await nuxt.close()
      await rm(buildDir, { recursive: true, force: true })
    }
  }, 60_000)

  it('serves permanent redirects with the Nitro 3 route rules', async () => {
    const config = await loadNuxtConfig({ cwd: rootDir })
    const root = await mkdtemp(join(tmpdir(), 'harlanzw-redirects-'))
    const nitro = await createNitro({
      rootDir: root,
      preset: 'node-server',
      builder: 'rollup',
      routeRules: config.routeRules,
    })
    try {
      await build(nitro)
      const preview = await startPreview({ rootDir: root })
      try {
        for (const [path, location] of [
          ['/hire', '/'],
          ['/meet', '/'],
          ['/blog/building-unlighthouse', 'https://unlighthouse.dev/'],
          ['/export-blockfolio', 'https://github.com/harlan-zw/blockfolio-php'],
        ]) {
          const response = await preview.fetch(new Request(`http://localhost${path}`))
          expect(response.status).toBe(301)
          expect(response.headers.get('location')).toBe(location)
        }
      }
      finally {
        await preview.close()
      }
    }
    finally {
      await nitro.close()
      await rm(root, { recursive: true, force: true })
    }
  }, 60_000)
})

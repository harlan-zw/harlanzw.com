import { isExpectedNitroBuildWarning } from './build/warnings.ts'
import { externalCheckin } from './shared/checkin-external.ts'
import { site } from './shared/site.ts'

export default defineNuxtConfig({
  checkin: { external: externalCheckin },
  future: {
    compatibilityVersion: 5,
  },

  features: {
    devLogs: false,
  },

  compatibilityDate: '2026-10-19',

  nuxtDx: {
    report: true,
  },

  // One Report Policy for the browser and the Worker. The module owns
  // registration, the enable gate, the Drop Rules and the Redaction Rules.
  // `dataCollection: 'none'` keeps this site's current setting: no personal
  // field the Sentry SDK collects by default is ever sent.
  nuxtSentry: {
    dsn: 'https://8b3cdae1f3b66b32c99644bdc5da7529@o4510507748163584.ingest.us.sentry.io/4511887363211264',
    project: 'harlanzw-com',
    dataCollection: 'none',
    policy: {
      // The article-stats route intentionally returns 503 when the Hogwild
      // upstream is unavailable. A transient blip is not an error to report.
      dropServerStatus: [404, 503],
      // A dead URL throws the same expected 404 in the browser as on the
      // Worker. The vue-error hook reports it as unhandled. The 401 and 403
      // entries pin the module's browser noise defaults.
      dropClientStatus: [401, 403, 404],
      // Legacy bundles fan Nuxt's outdated-build check out over a
      // BroadcastChannel. After a bfcache or frozen-tab restore the channel is
      // closed, and postMessage throws a benign InvalidStateError.
      // `multiTab: false` stopped new bundles opening the channel, and the
      // Chrome and Safari wordings already hit the module's built-in
      // `Channel is closed` drop. Firefox words every InvalidStateError the
      // same way, so this matches the message, not the frame: Drop Rules run
      // before source maps resolve, when frames still point at hashed chunks.
      ignoreErrors: [/An attempt was made to use an object that is not, or is no longer, usable/i],
    },
  },

  modules: [
    '@harlan-zw/nuxt-checkin',
    '@harlan-zw/nuxt-cloudflare',
    '@harlan-zw/nuxt-dx',
    '@nuxt/a11y',
    '@nuxtjs/html-validator',
    '@harlan-zw/nuxt-github-sponsors',
    '@nuxt/fonts',
    '@nuxtjs/seo',
    '@nuxt/ui',
    '@harlan-zw/comark-content',
    '@nuxt/image',
    '@vueuse/nuxt',
    '@sentry/nuxt/module',
    '@harlan-zw/nuxt-sentry',
  ],

  css: ['~/assets/css/main.css'],

  hooks: {
    // A zone rewrite rule serves a prerendered page's `.md` asset for
    // `Accept: text/markdown`, so the page's HTML must vary on Accept too.
    // One exact path per page: a `/blog/*` glob also matches `/blog/x.md`,
    // which `/*.md` already varies, and Cloudflare would send `Accept, Accept`.
    // See docs/runbooks/markdown-negotiation.md.
    'nitro:init': function (nitro) {
      nitro.hooks.hook('prerender:done', ({ prerenderedRoutes }) => {
        for (const { route, fileName, error } of prerenderedRoutes) {
          if (error || !fileName?.endsWith('.html'))
            continue
          const rule = nitro.options.routeRules[route] ||= {}
          rule.headers = { ...rule.headers, vary: 'Accept' }
        }
      })
    },
  },

  experimental: {
    checkOutdatedBuildInterval: 5 * 60 * 1000,
    ssrStreaming: true,
    strictRouteTypes: true,
    // Nuxt 4.6.2 empties nitro auto-import presets under compatibilityVersion 5,
    // which breaks nitro's own cloudflare dev plugin (`getRequestURL` import).
    // Keep them on until Nuxt restores the presets.
    nitroAutoImports: true,
    // Answer a path no page can match with a 404 before the app renders.
    // A root catch-all page turns this off (NUXT_B4019), so content routes are
    // scoped to `index.vue`, `[page].vue` and `blog/[...slug].vue`.
    early404: true,
  },

  runtimeConfig: {
    checkinToken: '',
    checkinEnvironment: 'production',
    checkinDeployment: process.env.GITHUB_SHA || '',
    hogwildStatsToken: '',
    hogwildStatsUrl: 'https://hogwild.harlanzw.com/api/article-stats',
    githubSponsors: {
      token: '',
    },
  },

  skewProtection: {
    updateStrategy: 'polling',
    reloadStrategy: 'idle',
    multiTab: false,
  },

  aiReady: {
    llmsTxt: { directive: { html: true } },
    database: { type: 'd1', bindingName: 'DB' },
    // Allow search, AI answers, and AI training. An unset `aiTrain` writes `ai-train=no`.
    contentSignal: { search: true, aiInput: true, aiTrain: true },
  },

  githubSponsors: {
    login: 'harlan-zw',
    mode: 'runtime',
    route: '/api/sponsors',
    overrides: {
      MassiveMonster: { websiteUrl: 'https://massivemonster.co' },
    },
  },

  site: {
    name: site.name,
    logo: site.logo,
    url: site.url,
    description: site.description,
    defaultLocale: site.language,
    // Nav, breadcrumbs, and article links are all authored bare (`/blog`),
    // so the bare form is canonical. Sitemap entries, canonical tags, and the
    // link checker then agree with those links instead of warning on them.
    trailingSlash: false,
  },

  ui: {
    theme: {
      colors: ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'],
    },
  },

  fonts: {
    providers: {
      adobe: false,
      bunny: false,
      fontshare: false,
      fontsource: false,
      google: false,
      googleicons: false,
      npm: false,
    },
    families: [
      {
        name: 'Overused Grotesk',
        src: '/fonts/overused-grotesk-variable.woff2',
        weight: [300, 900],
        // OG templates request normal faces, so register the upright variable font.
        style: 'normal',
        display: 'swap',
        global: true,
        preload: true,
      },
      {
        name: 'Commit Mono',
        provider: 'local',
        weights: [400, 700],
        styles: ['normal'],
        subsets: ['latin'],
        formats: ['woff2'],
        global: true,
        preload: true,
      },
    ],
  },

  icon: {
    provider: 'none',
    serverBundle: false,
    clientBundle: {
      icons: [
        'emojione-v1:flag-for-australia',
        'emojione-v1:gem-stone',
        'ic:twotone-route',
        'line-md:heart',
        'line-md:discord',
        'line-md:github',
        'line-md:lightbulb',
        'line-md:text-box-multiple',
        'logos:laravel',
        'logos:eslint',
        'logos:lighthouse',
        'logos:nuxt-icon',
        'logos:vueuse',
        'logos:youtube-icon',
        'lucide:triangle',
        'lucide:bot',
        'lucide:cloud',
        'lucide:search',
        'lucide:settings',
        'lucide:shield-check',
        'noto:bento-box',
        'noto:check-mark',
        'noto:framed-picture',
        'noto:seal',
        'noto:wood',
        'noto:world-map',
        'simple-icons:x',
        'vscode-icons:file-type-js',
        'vscode-icons:file-type-nuxt',
        'vscode-icons:file-type-text',
        'vscode-icons:file-type-typescript',
        'vscode-icons:file-type-vue',
      ],
      scan: true,
      sizeLimitKb: 256,
    },
  },

  colorMode: {
    preference: 'system',
    fallback: 'dark',
    classSuffix: '',
  },

  app: {
    head: {
      htmlAttrs: {
        lang: site.language,
        dir: 'ltr',
      },
      title: site.name,
      meta: [
        { name: 'theme-color', content: '#f9f9f9', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#171b22', media: '(prefers-color-scheme: dark)' },
      ],
      templateParams: {
        separator: '·',
      },
      script: [
        {
          'src': 'https://idea-lets-dance.harlanzw.com/script.js',
          'data-spa': 'auto',
          'data-site': 'VDJUVDNA',
          'defer': true,
        },
      ],
      link: [
        { rel: 'preconnect', href: 'https://res.cloudinary.com', crossorigin: '' },
      ],
    },
  },

  htmlValidator: {
    failOnError: true,
    options: {
      rules: {
        'long-title': 'off',
        // Markdown images render inside paragraphs, where a native
        // block-level figure would produce invalid HTML.
        'prefer-native-element': 'off',
      },
    },
  },

  image: {
    provider: process.env.NODE_ENV === 'development' ? 'ipx' : 'ipxStatic',
    cloudinary: {
      baseURL: 'https://res.cloudinary.com/dl6o1xpyq/image/upload/images',
      modifiers: {
        quality: 'auto:best',
        dpr: 'auto',
      },
    },
    domains: ['avatars0.githubusercontent.com'],
  },

  ogImage: {
    componentDirs: ['app/components/OgImage'],
  },

  routeRules: {
    '/**': {
      ssr: true,
      streaming: false,
      headers: {
        'permissions-policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'strict-transport-security': 'max-age=86400',
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
      },
    },
    '/api/**': { prerender: false, robots: false },
    '/blog/ai-workflow/factory/**': {
      // This diagram is served by the production static asset store. It has no
      // local Nuxt route, so following the article iframe during prerender fails.
      prerender: false,
      robots: false,
      // CSP overrides X-Frame-Options without duplicate static header values.
      headers: { 'content-security-policy': 'frame-ancestors \'self\'' },
    },
    // `/hire` and `/meet` were removed in the Nuxt v4 rewrite with no direct
    // replacement; redirect to the homepage rather than leave them 404ing
    // for the traffic and backlinks that still land on them. Prerendered, each
    // becomes a static refresh page that answers 200, so only the Worker can
    // send the 301.
    '/hire': { redirect: { to: '/', status: 301 }, prerender: false },
    '/meet': { redirect: { to: '/', status: 301 }, prerender: false },
    // Removed pages that external sites still link to. Each redirects to the
    // project the page described, so the link keeps its meaning.
    '/blog/building-unlighthouse': { redirect: { to: 'https://unlighthouse.dev/', status: 301 }, prerender: false },
    '/export-blockfolio': { redirect: { to: 'https://github.com/harlan-zw/blockfolio-php', status: 301 }, prerender: false },
    '/sponsors': { prerender: false },
    '/experimental': { prerender: false, robots: false, streaming: true },
  },

  vite: {
    build: {
      rolldownOptions: {
        checks: {
          // Small builds make normal Tailwind and font work dominate timings.
          pluginTimings: false,
        },
      },
    },
  },

  nitro: {
    // Use Node for Vite SSR during development. The Cloudflare deployment uses workerd.
    devServer: { runner: 'node-worker' },
    compatibilityDate: {
      cloudflare: '2026-10-19',
    },
    prerender: {
      // Write `/blog/x.html`, not `/blog/x/index.html`. Workers static assets
      // redirect a bare URL to its subfolder index, so every page answered with
      // a 307 to a trailing-slash URL that canonical and the sitemap do not use.
      autoSubfolderIndex: false,
    },
    preset: 'cloudflare-module',
    cloudflare: {
      deployConfig: true,
      nodeCompat: true,
    },
    // Shiki's Oniguruma binary has JS imports, so unwasm intentionally uses
    // module mode for Cloudflare instead of WebAssembly ESM integration.
    wasm: {
      silent: true,
    },
    rollupConfig: {
      onwarn(warning, warn) {
        if (!isExpectedNitroBuildWarning(warning))
          warn(warning)
      },
    },
  },

  prerender: {
    crawlLinks: true,
    // AI Ready 2 used to pull the sitemap into the prerender. Keep it a static file.
    routes: ['/', '/feed.xml', '/feed.json', '/feed.atom', '/sitemap.xml'],
  },

  // `@harlan-zw/nuxt-sentry` sets `sourcemap.client` to 'hidden' when a Sentry
  // auth token is present. It never writes `sourcemap.server`, and Nuxt defaults
  // that to true, so state it here. Server maps add 79 files to the Worker
  // upload, for no payoff: Nitro stacks are already readable.
  sourcemap: { server: false },

  devtools: {
    enabled: true,
  },
})

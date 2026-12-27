// Measures the game's render loop in a real browser. See bench/README.md.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import { install, play } from './page.js';
import { combine, summarize } from './stats.js';

const TARGET_FPS = 120;
const BUDGET = 1000 / TARGET_FPS;
const SCENE = { warmupMs: 1500, stainMs: 500, frameMs: BUDGET };
const GPU_FLAGS = { default: [], high: ['--force_high_performance_gpu'], none: ['--disable-gpu', '--enable-unsafe-swiftshader'] };
const ROWS = [
  ['Render loop CPU, median (ms)', 'cpuMedian', 2],
  ['Render loop CPU, 95th percentile (ms)', 'cpuP95', 2],
  ['Render loop CPU, 99th percentile (ms)', 'cpuP99', 2],
  ['GPU, median (ms)', 'gpuMedian', 2],
  ['GPU, 95th percentile (ms)', 'gpuP95', 2],
  ['GPU, 99th percentile (ms)', 'gpuP99', 2],
  ['Time between frames, median (ms)', 'intervalMedian', 2],
  ['Time between frames, 95th percentile (ms)', 'intervalP95', 2],
  ['Time between frames, 99th percentile (ms)', 'intervalP99', 2],
  [`Frames over ${BUDGET.toFixed(2)} ms (%)`, 'latePercent', 1],
  ['Average FPS', 'fps', 0],
  ['Most draw calls in a frame', 'drawCalls', 0],
  ['Most triangles in a frame', 'triangles', 0],
  ['Load time (ms)', 'loadMs', 0],
];

const root = fileURLToPath(new URL('..', import.meta.url));
const { values: options } = parseArgs({
  options: {
    before: { type: 'string' },
    runs: { type: 'string', default: '3' },
    gpu: { type: 'string', default: 'both' },
    tool: { type: 'string', default: '1' },
    headless: { type: 'boolean', default: process.platform === 'linux' && !process.env.DISPLAY },
  },
});
const runs = Number(options.runs);
if (!Number.isInteger(runs) || runs < 1) throw new Error('--runs must be a whole number above 0');
if (options.gpu !== 'both' && !GPU_FLAGS[options.gpu]) throw new Error('--gpu must be default, high, none or both');
if (!['1', '2', '3'].includes(options.tool)) throw new Error('--tool must be 1, 2 or 3');

const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'clean-up-crew-bench-'));

function buildGame(source, name) {
  const outDir = path.join(temporary, name);
  execFileSync(process.execPath, [path.join(root, 'bench', 'build.mjs'), source, outDir], { cwd: source, stdio: 'inherit' });
}

// Builds another commit in a temporary folder, with that commit's own dependencies.
function buildCommit(commit) {
  const source = path.join(temporary, 'source');
  git('worktree', 'add', '--quiet', '--detach', source, commit);
  try {
    const npm = process.env.npm_execpath;
    if (!npm) throw new Error('Start this with "npm run bench"');
    execFileSync(process.execPath, [npm, 'ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: source });
    buildGame(source, 'before');
  } finally {
    git('worktree', 'remove', '--force', source);
  }
}

function serve(folder) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    const file = path.join(folder, decodeURIComponent(pathname));
    if (!file.startsWith(folder + path.sep) || !fs.existsSync(file)) return response.writeHead(404).end();
    response.writeHead(200, {
      'Content-Type': types[path.extname(file)] ?? 'application/octet-stream',
      // Together these give the page a clock that is precise to 0.005 ms, not 0.1 ms.
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function measure(url, gpu) {
  const profile = fs.mkdtempSync(path.join(temporary, 'profile-'));
  const context = await chromium.launchPersistentContext(profile, {
    // CHROME_PATH is for machines where Chrome is not in the usual place.
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: options.headless,
    viewport: options.headless ? { width: 1920, height: 1080 } : null,
    args: [...GPU_FLAGS[gpu], ...(options.headless ? [] : ['--start-fullscreen'])],
  });
  try {
    const page = context.pages()[0] ?? (await context.newPage());
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(install);
    await page.goto(url);
    await page.waitForFunction(() => window.game && window.bench.loadMs);
    const sample = await page.evaluate(play, { ...SCENE, tool: options.tool });
    if (errors.length) throw new Error(`The game reported an error: ${errors[0]}`);
    if (sample.scrubbed < sample.stains) {
      console.warn(`Warning: only ${sample.scrubbed} of ${sample.stains} stains were cleaned, so this run did less work than usual.`);
    }
    return {
      renderer: sample.renderer,
      software: sample.software,
      resolution: sample.resolution,
      chrome: context.browser()?.version() ?? 'unknown',
      metrics: summarize(sample, BUDGET),
    };
  } finally {
    await context.close();
  }
}

const format = (value, digits) => (value == null ? 'not available' : value.toFixed(digits));

function report({ renderer, software, before, after }) {
  console.log(`\n### ${renderer}\n`);
  console.log(before ? '| Metric | Before | After | Change |\n| --- | --- | --- | --- |' : '| Metric | Result |\n| --- | --- |');
  for (const [label, key, digits] of ROWS) {
    const now = after[key];
    if (!before) {
      console.log(`| ${label} | ${format(now, digits)} |`);
      continue;
    }
    const then = before[key];
    const change = then && now != null ? `${now >= then ? '+' : ''}${(((now - then) / then) * 100).toFixed(1)}%` : '';
    console.log(`| ${label} | ${format(then, digits)} | ${format(now, digits)} | ${change} |`);
  }
  if (software) {
    console.log('\nNo GPU here, so nothing was drawn and only the CPU time was measured. Only compare it with a run on this same machine.');
  }
}

const samples = new Map(); // GPU name to its runs, for each side
const commits = {};
let server;
try {
  const sides = options.before ? ['before', 'after'] : ['after'];
  if (options.before) {
    commits.before = git('rev-parse', '--short', `${options.before}^{commit}`);
    console.log(`Building ${commits.before}...`);
    buildCommit(commits.before);
  }
  commits.after = git('rev-parse', '--short', 'HEAD') + (git('status', '--porcelain') ? ' with uncommitted changes' : '');
  buildGame(root, 'after');
  server = await serve(temporary);

  let defaultSample;
  let gpus = options.gpu === 'both' ? ['default', 'high'] : [options.gpu];
  for (let run = 1; run <= runs; run++) {
    // Swap the order each time, so that a laptop warming up does not favour one side.
    const order = run % 2 ? sides : sides.toReversed();
    for (const gpu of [...gpus]) {
      for (const side of order) {
        console.log(`Run ${run} of ${runs}, ${gpu} GPU, ${side}...`);
        const sample = await measure(`http://127.0.0.1:${server.address().port}/${side}/index.html`, gpu);
        if (gpu === 'default') defaultSample = sample;
        if (gpu === 'high' && sample.renderer === defaultSample?.renderer) {
          gpus = ['default']; // this machine has only one GPU to offer
          break;
        }
        if (!samples.has(sample.renderer)) samples.set(sample.renderer, { before: [], after: [] });
        samples.get(sample.renderer)[side].push(sample);
      }
      if (defaultSample?.software) break; // no GPU at all
    }
  }
} finally {
  server?.close();
  try {
    fs.rmSync(temporary, { recursive: true, force: true, maxRetries: 10 });
  } catch (error) {
    console.warn(`Could not delete ${temporary}: ${error.message}`);
  }
}

const metricsOf = (group) => (group.length ? combine(group.map(({ metrics }) => metrics)) : undefined);
const results = [...samples].map(([renderer, { before, after }]) => ({
  renderer,
  software: after[0].software,
  resolution: after[0].resolution,
  before: metricsOf(before),
  after: metricsOf(after),
}));
const output = {
  date: new Date().toISOString(),
  commits,
  machine: `${os.cpus()[0].model.trim()}, ${os.type()} ${os.release()}`,
  chrome: [...samples.values()][0].after[0].chrome,
  headless: options.headless,
  runs,
  tool: options.tool,
  targetFps: TARGET_FPS,
  results,
};
for (const result of results) report(result);
console.log(`\n${commits.before ? `Before: ${commits.before}. After: ${commits.after}` : `Commit: ${commits.after}`}. ${output.machine}. Chrome ${output.chrome}, ${results[0].resolution}${options.headless ? ', headless' : ''}. Tool ${options.tool}. Median of ${runs} runs.`);

const saved = path.join(root, 'bench-results', `${output.date.replace(/[:.]/g, '-')}.json`);
fs.mkdirSync(path.dirname(saved), { recursive: true });
fs.writeFileSync(saved, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Saved to ${path.relative(process.cwd(), saved)}`);

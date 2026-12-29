// These two functions run inside the browser, not in Node.

// Runs before the game loads. Times each call of the game's render loop, on the
// CPU with a clock and on the GPU with a timer query.
export function install() {
  const bench = (window.bench = {
    recording: false, beforeFrame: null, loadMs: null,
    cpu: [], gpu: [], starts: [], calls: [], triangles: [],
  });
  const pending = [];
  let gl = null;
  let timer = null;

  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const context = getContext.call(this, type, ...rest);
    if (this.id === 'scene' && type === 'webgl2' && context && !gl) {
      gl = bench.gl = context;
      timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      bench.renderer = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    }
    return context;
  };

  // GPU times arrive a few frames late.
  function collectGpuTimes() {
    while (pending.length && gl.getQueryParameter(pending[0].query, gl.QUERY_RESULT_AVAILABLE)) {
      const { query, recorded } = pending.shift();
      const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT); // true: the time is unreliable
      if (recorded && !disjoint) bench.gpu.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(query);
    }
  }

  const nextFrame = window.requestAnimationFrame.bind(window);
  const tick = (callback, now) => {
    if (!gl) return callback(now);
    bench.beforeFrame?.(now);
    let query = null;
    if (timer) {
      collectGpuTimes();
      query = gl.createQuery();
      gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
    }
    const start = performance.now();
    callback(now);
    const end = performance.now();
    if (query) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      pending.push({ query, recorded: bench.recording });
    }
    bench.loadMs ??= end;
    if (bench.recording) {
      const { render } = window.game.renderer.info;
      bench.cpu.push(end - start);
      bench.starts.push(start);
      bench.calls.push(render.calls);
      bench.triangles.push(render.triangles);
    }
  };
  window.requestAnimationFrame = (callback) => {
    bench.next = callback;
    return nextFrame((now) => {
      if (!bench.stepping) tick(callback, now);
    });
  };

  // For machines without a GPU, where drawing in software takes most of the time and
  // varies wildly. Runs the render loop back to back, with nothing drawn, as if each
  // frame came exactly on time. Only the CPU time means anything afterwards.
  bench.step = (frameMs) => {
    bench.stepping = true;
    timer = null;
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
      gl[name] = () => {};
    }
    let now = performance.now();
    while (bench.beforeFrame) tick(bench.next, (now += frameMs));
    bench.starts = [];
    bench.gpu = [];
  };
}

// The benchmark scene: clean every stain in turn with the tool made for it, always from
// the same places.
export async function play({ warmupMs, stainMs, frameMs, place, job }) {
  const { bench, game } = window;
  if (place && !game.goTo?.(place)) console.warn(`No ${place} here, so this measures the first place`);
  game.buyStainUpgrades?.(); // or tough stains would not give way
  if (job) {
    const type = game.game?.jobTypes?.find(({ id }) => id === job);
    if (type) {
      game.progress.earn(1e6); // the highest ranks have the largest jobs
      game.game.start(game.game.job.place, type);
    } else console.warn(`No ${job} job here, so this measures the usual one`);
  }
  const { camera, player, renderer, stains } = game;
  const Vector3 = camera.position.constructor;

  // Start playing without capturing the mouse, which needs window focus.
  player.controls.isLocked = true;
  player.controls.dispatchEvent({ type: 'lock' });
  window.dispatchEvent(new MouseEvent('mousedown', { button: 0 }));
  // Count the whole frame: the game draws the street and the tool separately.
  renderer.info.autoReset = false;

  // Commits from before there were places have only these three kinds.
  const toolKey = game.toolKey ?? ((kind) => ({ grime: 'Digit1', dirt: 'Digit2', spill: 'Digit3' })[kind]);
  let key = null;
  const visit = (index) => {
    const { mesh, kind } = stains[index % stains.length];
    if (key !== toolKey(kind)) {
      key = toolKey(kind);
      window.dispatchEvent(new KeyboardEvent('keydown', { code: key }));
    }
    const normal = new Vector3(0, 0, 1).applyQuaternion(mesh.quaternion);
    const offset = normal.y > 0.5
      ? new Vector3(-mesh.position.x, 0, -mesh.position.z).setLength(2.5) // on the ground
      : normal.multiplyScalar(3); // on a wall
    const stand = (share) =>
      camera.position.set(mesh.position.x + offset.x * share, 1.7, mesh.position.z + offset.z * share);
    stand(1);
    // Come closer where something is in the way, such as in the gap behind a house.
    if (game.trash?.inSight?.(camera.position, mesh.position) === false) stand(0.45);
    camera.lookAt(mesh.position);
    camera.updateMatrix();
  };

  const scrubbed = new Set();
  let begin = null;
  const software = /swiftshader|llvmpipe|basic render/i.test(bench.renderer);
  await new Promise((done) => {
    bench.beforeFrame = (now) => {
      begin ??= now;
      const elapsed = now - begin;
      renderer.info.reset();
      stains.forEach((stain, i) => {
        if (stain.mask.progress > 0.01) scrubbed.add(i);
        if (stain.mask.progress <= 0.8) return;
        stain.reset(); // never finish the level
        // Show the reward for a clean stain all the same. Older commits have none.
        game.progress?.earn(10);
        game.game?.events?.emit('stain-cleaned', { kind: stain.kind, pay: 10, at: stain.mesh.position });
      });
      if (elapsed < warmupMs) {
        visit(Math.floor((elapsed / warmupMs) * stains.length)); // load everything once
      } else if (elapsed < warmupMs + stainMs * stains.length) {
        bench.recording = true;
        visit(Math.floor((elapsed - warmupMs) / stainMs));
      } else {
        bench.recording = false;
        bench.beforeFrame = null;
        done();
      }
    };
    if (software) bench.step(frameMs);
  });
  await new Promise((resolve) => setTimeout(resolve, 300)); // let the last GPU times arrive

  const { cpu, gpu, starts, calls, triangles, loadMs, gl } = bench;
  return {
    cpu, gpu, starts, calls, triangles, loadMs,
    renderer: bench.renderer,
    software,
    resolution: `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`,
    scrubbed: scrubbed.size,
    stains: stains.length,
  };
}

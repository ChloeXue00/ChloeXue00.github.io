(() => {
  const stage = document.querySelector('.ribbon-stage');
  const poster = stage.querySelector('img');
  const canvas = stage.querySelector('canvas');
  const toggle = document.querySelector('.ribbon-toggle');

  const vertexSource = `
    attribute vec2 aPoint;
    varying vec2 vUv;
    void main() {
      gl_Position = vec4(aPoint, 0.0, 1.0);
      vUv = vec2(0.5 + aPoint.x * 0.5, 0.5 - aPoint.y * 0.5);
    }
  `;

  const fragmentSource = `
    precision mediump float;
    varying vec2 vUv;
    uniform sampler2D uArtwork;
    uniform float uTime;
    uniform vec2 uPointer;

    float ribbonColor(vec3 c) {
      return smoothstep(0.078, 0.24, c.r - min(c.g, c.b));
    }

    void main() {
      vec2 uv = vUv;
      vec3 still = texture2D(uArtwork, uv).rgb;
      float span = smoothstep(0.02, 0.18, uv.x) * (1.0 - smoothstep(0.88, 0.995, uv.x));
      float area = smoothstep(0.17, 0.28, uv.y) * (1.0 - smoothstep(0.68, 0.81, uv.y));
      float envelope = span * area;
      float influence = exp(-8.0 * abs(uv.x - uPointer.x));
      float ripple = 0.014 * sin(uv.x * 21.0 - uTime * 1.68 + uv.y * 7.0);
      float drift = 0.008 * sin(uv.x * 11.0 - uTime * 0.78);
      float tilt = (uPointer.y - 0.5) * influence * 0.057;
      vec2 bend = vec2(0.004 * sin(uv.y * 19.0 - uTime * 1.16), ripple + drift + tilt);
      vec3 refraction = texture2D(uArtwork, uv + envelope * bend).rgb;
      float material = max(ribbonColor(still), ribbonColor(refraction));
      vec3 color = mix(still, refraction, envelope * material);

      // Phase travels along the translucent material, so highlights follow the original folds.
      float highlight = pow(max(0.0, cos(uv.x * 15.2 - uTime * 1.27 + uv.y * 3.9)), 8.0);
      float sheen = pow(max(0.0, cos(uv.x * 27.0 - uTime * 1.54 - uv.y * 5.0)), 6.0);
      float pulse = (0.34 * highlight + 0.14 * sheen) * envelope * material;
      color = mix(color, vec3(1.0, 0.88, 0.76), pulse);
      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function shader(gl, kind, code) {
    const result = gl.createShader(kind);
    gl.shaderSource(result, code);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(result));
    }
    return result;
  }

  async function start() {
    await poster.decode();
    const gl = canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false, powerPreference: 'low-power',
      // Keep the latest painted frame visible when the visitor pauses.
      preserveDrawingBuffer: true,
    });
    if (!gl) return;

    const program = gl.createProgram();
    gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, 'aPoint');
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, poster);
    gl.uniform1i(gl.getUniformLocation(program, 'uArtwork'), 0);

    const timeUniform = gl.getUniformLocation(program, 'uTime');
    const pointerUniform = gl.getUniformLocation(program, 'uPointer');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let playing = !reducedMotion.matches;
    let inView = false;
    let contextLost = false;
    let frameRequest = 0;
    let lastFrame;
    let elapsed = 0;
    const pointer = { x: 0.5, y: 0.5 };
    const target = { ...pointer };

    function running() {
      return playing && inView && !document.hidden && !contextLost;
    }

    function resize() {
      const { width, height } = stage.getBoundingClientRect();
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1050 / width);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (stage.hasAttribute('data-rendered') && !contextLost) render();
    }

    function render() {
      gl.uniform1f(timeUniform, elapsed);
      gl.uniform2f(pointerUniform, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      stage.setAttribute('data-rendered', '');
    }

    function tick(timestamp) {
      frameRequest = 0;
      if (!running()) return;
      if (lastFrame === undefined || timestamp - lastFrame >= 1000 / 34) {
        const step = lastFrame === undefined ? 0 : Math.min(0.058, (timestamp - lastFrame) / 1000);
        elapsed += step;
        lastFrame = timestamp;
        pointer.x += (target.x - pointer.x) * 0.12;
        pointer.y += (target.y - pointer.y) * 0.12;
        render();
      }
      frameRequest = requestAnimationFrame(tick);
    }

    function update() {
      toggle.toggleAttribute('data-paused', !playing);
      toggle.textContent = playing ? '暂停动效' : '播放动效';
      if (running()) {
        if (!frameRequest) frameRequest = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(frameRequest);
        frameRequest = 0;
        lastFrame = undefined;
      }
    }

    resize();
    new ResizeObserver(resize).observe(stage);
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }).observe(stage);
    document.addEventListener('visibilitychange', update);
    reducedMotion.addEventListener('change', ({ matches }) => {
      playing = !matches;
      if (matches) stage.removeAttribute('data-rendered');
      update();
    });
    toggle.addEventListener('click', () => {
      playing = !playing;
      update();
    });
    stage.addEventListener('pointermove', (event) => {
      if (!playing || event.pointerType === 'touch') return;
      const bounds = stage.getBoundingClientRect();
      target.x = (event.clientX - bounds.left) / bounds.width;
      target.y = (event.clientY - bounds.top) / bounds.height;
    });
    stage.addEventListener('pointerleave', () => { target.x = target.y = 0.5; });
    canvas.addEventListener('webglcontextlost', () => {
      contextLost = true;
      stage.removeAttribute('data-rendered');
      toggle.hidden = true;
      update();
    }, { once: true });
    toggle.hidden = false;
    update();
  }

  start().catch(() => {
    stage.removeAttribute('data-rendered');
    toggle.hidden = true;
  });
})();

/**
 * Zero-Build WebGL2 Shader Visual Cartridge Example — Harmonic Cyber Plasma
 * Demonstrates hardware-accelerated `renderer: 'webgl2'` context hot-swapping in STRUDEL AI.
 * Modulated in real time by Master/Stem Audio Peak, Strudel `cycle`, and Knobs K1..K4!
 */

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform float u_time;
uniform float u_peak;
uniform float u_morph;
uniform vec2 u_res;
out vec4 outColor;

void main() {
  vec2 uv = (v_uv - 0.5) * vec2(u_res.x / max(1.0, u_res.y), 1.0);
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float wave = sin(r * (10.0 + u_morph * 14.0) - u_time * 3.2 + sin(a * 4.0 + u_time));
  float ring = smoothstep(0.06, 0.0, abs(fract(r * 4.0 - u_time * 0.5) - 0.5) - u_peak * 0.18);
  vec3 cyan = vec3(0.08, 0.78, 0.92);
  vec3 amber = vec3(0.96, 0.62, 0.05);
  vec3 bg = vec3(0.025, 0.04, 0.07);
  vec3 col = bg + cyan * max(0.0, wave) * (0.35 + u_peak * 0.9) + amber * ring * 0.65;
  outColor = vec4(col, 1.0);
}`;

export default function createWebGl2PlasmaCartridge() {
  let gl = null;
  let program = null;
  let vao = null;
  let uTime = null;
  let uPeak = null;
  let uMorph = null;
  let uRes = null;

  const compile = (context, type, src) => {
    const shader = context.createShader(type);
    context.shaderSource(shader, src);
    context.compileShader(shader);
    if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
      const info = context.getShaderInfoLog(shader);
      context.deleteShader(shader);
      throw new Error(`Shader error: ${info}`);
    }
    return shader;
  };

  return {
    id: 'example:plasma-webgl2',
    type: 'visual-cartridge',
    name: 'HARMONIC PLASMA (WEBGL2)',
    version: '1.0.0',
    author: 'Strudel AI Community',
    renderer: 'webgl2',

    mount(canvas) {
      gl = canvas.getContext('webgl2', { antialias: true });
      if (!gl) {
        throw new Error('WebGL2 no disponible en este dispositivo.');
      }

      const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(`Program link error: ${gl.getProgramInfoLog(program)}`);
      }

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const loc = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      uTime = gl.getUniformLocation(program, 'u_time');
      uPeak = gl.getUniformLocation(program, 'u_peak');
      uMorph = gl.getUniformLocation(program, 'u_morph');
      uRes = gl.getUniformLocation(program, 'u_res');
    },

    resize(w, h) {
      if (gl) gl.viewport(0, 0, w, h);
    },

    render(frame) {
      if (!gl || !program) return;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform1f(uTime, frame.isPlaying ? frame.cycle * 1.5 : frame.time * 0.6);
      gl.uniform1f(uPeak, frame.masterPeak);
      gl.uniform1f(uMorph, frame.knobsNormalized[0] ?? 0.5);
      gl.uniform2f(uRes, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },

    unmount() {
      if (gl && program) {
        gl.deleteProgram(program);
      }
      gl = null;
      program = null;
      vao = null;
    },
  };
}

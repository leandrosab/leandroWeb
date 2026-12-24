// The hero: lines up the photo and gives it a little depth.
// Wherever the pointer goes, the photo turns into a portrait made of source code.
(() => {
  const hero = document.querySelector('.hero'), canvas = hero.querySelector('.reveal'), disc = hero.querySelector('.disc');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHOTO = { w: 2576, h: 1449, faceX: 1640, faceY: 745, disc: 560, head: 1010 };  // measured on the photo
  let quality = 1, slow = 0;                                   // drops a step on devices that cannot keep up
  const clamp1 = v => Math.min(1, Math.max(-1, v));
  let W, H, s, x, y;

  function layout() {
    W = hero.clientWidth; H = hero.clientHeight;
    const narrow = matchMedia('(max-width:760px),(max-aspect-ratio:1/1)').matches;
    s = narrow ? Math.min(H * .7 / PHOTO.h, W * 1.02 / PHOTO.head) : H * .93 / PHOTO.h;
    const right = PHOTO.w - PHOTO.faceX;                       // the hand must reach the edge of the screen
    if (narrow) s = Math.max(s, W * .5 / right);
    const face = Math.max(W * .5, W - right * s);
    x = face - PHOTO.faceX * s; y = H - PHOTO.h * s;
    const r = PHOTO.disc * s, st = hero.style;
    st.setProperty('--w', PHOTO.w * s + 'px');
    st.setProperty('--x', x + 'px'); st.setProperty('--y', y + 'px');
    st.setProperty('--d', r * 2 + 'px');
    st.setProperty('--dx', face - r + 'px'); st.setProperty('--dy', y + PHOTO.faceY * s - r + 'px');
    const gap = parseFloat(getComputedStyle(hero.querySelector('.hero-text')).left);
    const room = narrow ? W - gap * 2 : face - r - gap * 1.7;
    st.setProperty('--name', Math.min(room / 2.95, H * (narrow ? .128 : .3)) + 'px');
  }
  layout();
  addEventListener('resize', layout);

  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return;                                             // no WebGL: the photo simply stays a photo

  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const NOISE = `
    vec2 h(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
      return mix(mix(dot(h(i),f),dot(h(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h(i+vec2(0,1)),f-vec2(0,1)),dot(h(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}`;
  // Trail: last frame drifts and fades a little, the pointer adds a soft stroke.
  const TRAIL = `precision highp float;varying vec2 v;uniform sampler2D last;uniform vec2 a,b;uniform float ratio,t,size,ink,fade;${NOISE}
    void main(){vec2 q=v*vec2(ratio,1.);
      vec2 d=vec2(n(q*3.+t*.25),n(q*3.+9.-t*.25))*.0032;
      float k=texture2D(last,v+d).r-fade;
      vec2 pa=q-a*vec2(ratio,1.),ba=(b-a)*vec2(ratio,1.);
      float l=length(pa-ba*clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.));
      k=max(k,ink*smoothstep(size,0.,l));
      gl_FragColor=vec4(vec3(k),1.);}`;
  const DRAW = `precision highp float;varying vec2 v;uniform sampler2D trail,code,photo,depth;uniform vec2 res,off,look;uniform float ratio,t;uniform vec2 sc;uniform vec3 disc;${NOISE}
    float box(vec2 u){return step(0.,u.x)*step(u.x,1.03)*step(0.,u.y)*step(u.y,1.03);}   // a bit over, so the shift never shows an edge
    void main(){vec2 q=v*vec2(ratio,1.);
      vec2 px=vec2(v.x,1.-v.y)*res, uv=(px-off)/sc;
      if(uv.x<-.03||uv.y<-.03){if(texture2D(trail,v).r<.12){gl_FragColor=vec4(0.);return;}}       // empty background: nothing to do
      vec2 u=uv;for(int i=0;i<2;i++)u=uv+look*(texture2D(depth,u).r-.42);                    // near things move more than far things
      vec4 me=texture2D(photo,u)*box(u);
      float k=texture2D(trail,v).r;if(k<.12){gl_FragColor=me;return;}
      k+=n(q*4.+t*.2)*.10+n(q*9.-t*.3)*.04;
      float m=smoothstep(.29,.305,k);
      if(m<=0.){gl_FragColor=me;return;}
      float ring=smoothstep(disc.z,disc.z-1.5,length(px-disc.xy));
      vec3 col=mix(vec3(.141,.220,1.),vec3(.09,.15,.86),ring);
      col=mix(col,vec3(1.),texture2D(code,u).r*box(u));
      gl_FragColor=vec4(mix(me.rgb,col,m),mix(me.a,1.,m));}`;

  function program(frag) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    return { p, u: name => gl.getUniformLocation(p, name) };
  }
  const trail = program(TRAIL), draw = program(DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function texture() {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    return t;
  }
  const TH = 256; let TW, bufs = [];
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5) * quality;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    TW = Math.round(TH * W / H);
    for (const b of bufs) { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f); }
    bufs = [0, 1].map(() => {
      const t = texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f };
    });
  }
  resize();
  addEventListener('resize', resize);

  let ready = false;
  const load = (src, format) => fetch(src).then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then(img => {
    const t = texture(); gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, img); return t;
  });
  let pics;
  Promise.all([load('img/code.webp', gl.LUMINANCE), load('img/leandro.webp', gl.RGBA), load('img/depth.webp', gl.RGB)])
    .then(t => { pics = t; ready = true; start(); })
    .catch(() => {});                                          // could not load: keep the plain photo

  let from = null, to = null, moved = -1e4, running = false, visible = true, then = 0;
  const point = (px, py, el) => {
    if (scrollY > H * .9 || el.closest?.('.menu')) return;
    const r = hero.getBoundingClientRect();
    to = [(px - r.left) / W, 1 - (py - r.top) / H]; moved = performance.now();
    if (!from) from = to;
  };
  addEventListener('pointermove', e => point(e.clientX, e.clientY, e.target), { passive: true });
  // while a finger scrolls the page there are no pointer events, so follow the touch itself
  addEventListener('touchstart', e => { from = null; point(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
  addEventListener('touchmove', e => point(e.touches[0].clientX, e.touches[0].clientY, e.target), { passive: true });

  let lx = 0, ly = 0, scrolled = -1e3;

  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    if (now - scrolled < 140 && hero.classList.contains('gl')) { then = now; requestAnimationFrame(frame); return; }   // leave the power to the scrolling
    if (now - moved > 2600 && now - then < 30) { requestAnimationFrame(frame); return; }   // nobody is moving: half the frames are enough
    const dt = Math.min(now - then, 50) / 16.7; then = now;
    slow = dt > (now - moved > 2600 ? 2.6 : 1.7) ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 20) {
      slow = 0; quality -= .25;
      if (quality < .5) { hero.querySelector('.me').style.animation = 'none'; hero.classList.remove('gl'); canvas.remove(); disc.style.transform = ''; running = false; ready = false; return; }   // too weak: show the plain photo
      resize();
    }
    const t = now / 1000, idle = now - moved > 2600;
    if (idle && t > 1.6) {                                     // nobody is moving: wander across the face
      const a = t * .85, fx = (x + PHOTO.faceX * s) / W, fy = 1 - (y + PHOTO.faceY * s) / H;
      to = [fx + Math.sin(a) * 430 * s / W, fy + Math.sin(a * 1.7 + .6) * 330 * s / H];
      if (!from || Math.hypot(to[0] - from[0], to[1] - from[1]) > .12) from = to;
    }
    // look towards the pointer, or sway a little when nobody is there
    const gx = idle || !to ? Math.sin(t * .7) * .55 : clamp1((to[0] * W - x - PHOTO.faceX * s) / (W * .5)), gy = idle || !to ? Math.cos(t * .53) * .4 : clamp1((to[1] - .5) * 2);
    lx += (gx - lx) * Math.min(1, .07 * dt); ly += (gy - ly) * Math.min(1, .07 * dt);
    disc.style.transform = `translate(${lx * -14}px,${ly * 9}px)`;
    const [src, dst] = bufs;
    gl.useProgram(trail.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, TW, TH);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t);
    gl.uniform1i(trail.u('last'), 0);
    gl.uniform2fv(trail.u('a'), from || [-9, -9]); gl.uniform2fv(trail.u('b'), to || [-9, -9]);
    gl.uniform1f(trail.u('ratio'), W / H); gl.uniform1f(trail.u('t'), t);
    gl.uniform1f(trail.u('size'), (W < 761 ? 430 : 330) * s / H); gl.uniform1f(trail.u('ink'), to ? 1 : 0); gl.uniform1f(trail.u('fade'), .0085 * dt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    from = to; bufs.reverse();

    gl.useProgram(draw.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, bufs[0].t); gl.uniform1i(draw.u('trail'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pics[0]); gl.uniform1i(draw.u('code'), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, pics[1]); gl.uniform1i(draw.u('photo'), 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, pics[2]); gl.uniform1i(draw.u('depth'), 3);
    gl.uniform2f(draw.u('look'), lx * -.024, ly * .020);
    gl.uniform2f(draw.u('res'), W, H); gl.uniform2f(draw.u('off'), x, y);
    gl.uniform1f(draw.u('ratio'), W / H); gl.uniform1f(draw.u('t'), t);
    gl.uniform2f(draw.u('sc'), PHOTO.w * s, PHOTO.h * s);
    gl.uniform3f(draw.u('disc'), x + PHOTO.faceX * s - lx * 14, y + PHOTO.faceY * s + ly * 9, PHOTO.disc * s);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    hero.classList.add('gl');                                  // from now on the canvas shows the photo
    requestAnimationFrame(frame);
  }
  function start() {
    if (running || !ready || calm) return;
    running = true; then = performance.now(); requestAnimationFrame(frame);
  }
  // the hero stays pinned under the page, so stop drawing once it is covered
  addEventListener('scroll', () => { scrolled = performance.now(); visible = scrollY < H * .98; start(); }, { passive: true });
  document.addEventListener('visibilitychange', start);
})();

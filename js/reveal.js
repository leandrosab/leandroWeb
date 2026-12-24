// The hero: lines up the photo and gives it a little depth.
// Wherever the pointer goes, Leandro turns into his code twin, wearing a 3D mask.
(() => {
  const hero = document.querySelector('.hero'), canvas = hero.querySelector('.reveal');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHOTO = { w: 2576, h: 1449, faceX: 1640, faceY: 745, disc: 560, head: 1010, maskX: 1640, maskY: 712, mask: 545 };  // measured on the photo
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
  // The mask: a distance field in its own space. x right, y up, z towards the viewer, about 1 unit in radius.
  const MASK = `
    float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
    float visor(vec3 p){float x=abs(p.x);return max(p.y-(.34-.10*x),(-.13+.17*x)-p.y);}     // below 0: inside the visor
    float vents(vec3 p){float x=abs(p.x),r=1.;for(int i=0;i<3;i++){float f=float(i);r=min(r,max(abs(p.y+.50+f*.105-x*.22)-.022,x-(.27-f*.045)));}return p.z>0.?r:1.;}
    float sd(vec3 p){
      float d=length(p*vec3(1.05,.95,.97))-1.;
      d=smin(d,length((p-vec3(0.,-.52,.40))*vec3(1.22,1.25,1.02))-.66,.16);
      vec3 q=vec3(abs(p.x),p.yz);
      d=max(d,dot(q,vec3(.843,.234,.484))-.90);                // flat facets, mirrored left and right
      d=max(d,dot(q,vec3(.577,-.489,.654))-.93);
      d=max(d,dot(q,vec3(.342,.831,.440))-.92);
      d=max(d,dot(q,vec3(.0,.342,.940))-.985);
      d=max(d,dot(q,vec3(.930,-.250,-.270))-.90);
      d=max(d,-p.y-1.03);
      if(p.z>0.){d+=.045*smoothstep(.02,-.02,visor(p));d+=.05*smoothstep(.012,-.012,vents(p));}
      return d;}
    float bits(vec2 p){vec2 c=floor(p);float row=h(vec2(c.y,3.)).x;                          // rows that look like lines of code
      float x=c.x-floor(t*(3.+3.*row));return step(-.25,h(vec2(floor(x/ (2.+floor(3.*fract(row*7.)))),c.y)).x)*step(.18,fract(p.y))*step(fract(p.y),.66);}
    float room(vec3 r){                                                                      // studio lights for the reflections
      return .10+.95*smoothstep(.45,.62,r.y)*smoothstep(1.,.8,r.y)*smoothstep(.9,.3,abs(r.x))+.75*smoothstep(.62,.72,-r.x)*smoothstep(-.5,.1,r.y)+.35*smoothstep(.75,.9,r.x)+.16*smoothstep(-.2,-.9,r.y);}
    vec4 mask(vec2 q,mat3 R,float aa){
      vec3 ro=R*vec3(q*.86,4.2),rd=R*normalize(vec3(q*.14,-4.2));
      float z=2.6,d=1.,near=1.;
      for(int i=0;i<64;i++){d=sd(ro+rd*z);near=min(near,d);if(d<.0006||z>6.)break;z+=d*.85;}
      float a=smoothstep(aa,0.,near);if(a<=0.)return vec4(0.);
      vec3 p=ro+rd*z;vec2 e=vec2(.007,0.);
      vec3 n=normalize(vec3(sd(p+e.xyy)-sd(p-e.xyy),sd(p+e.yxy)-sd(p-e.yxy),sd(p+e.yyx)-sd(p-e.yyx)));
      vec3 N=n*R,V=-rd*R,r=reflect(-V,N);                                                    // back to view space
      float diff=max(dot(N,normalize(vec3(-.45,.75,.55))),0.),fre=pow(1.-max(dot(N,V),0.),4.),env=room(r);
      float v=p.z>0.?visor(p):1.,ax=abs(p.x);
      vec3 base=vec3(.80,.82,.87);
      base=mix(base,vec3(.095,.105,.125),smoothstep(.008,-.008,p.y-(-.30+.20*ax)));           // dark chin
      base=mix(base,vec3(.78,.05,.08),smoothstep(.008,-.008,abs(p.x+.30)-.062)*step(.36,p.y)); // racing stripe
      base=mix(base,vec3(.10,.11,.13),smoothstep(.008,-.008,abs(p.x+.40)-.014)*step(.36,p.y));
      base=mix(base,vec3(.03),smoothstep(.006,-.012,p.z>0.?vents(p):1.));
      vec3 c=base*(.20+.72*diff)+env*(.20+.8*fre);
      c*=1.-.75*smoothstep(.022,.006,abs(v-.012));                                           // dark seam around the visor
      vec3 g=vec3(.012,.014,.03)+vec3(.38,.47,1.)*bits(vec2(p.x*46.,p.y*26.))*.85*smoothstep(-.015,-.07,v)+env*(.22+.9*fre);
      c=mix(c,g,smoothstep(.004,-.004,v));
      c*=.72+.28*smoothstep(-1.05,-.5,p.y);
      return vec4(pow(min(c,1.),vec3(.92)),a);}`;
  const DRAW = `precision highp float;varying vec2 v;uniform sampler2D trail,code,photo,depth;uniform vec2 res,off,look;uniform float ratio,t,aa;uniform vec2 sc;uniform vec3 disc,head;uniform mat3 pose;${NOISE}${MASK}
    float box(vec2 u){return step(0.,u.x)*step(u.x,1.03)*step(0.,u.y)*step(u.y,1.03);}   // a bit over, so the shift never shows an edge
    void main(){vec2 q=v*vec2(ratio,1.);
      vec2 px=vec2(v.x,1.-v.y)*res, uv=(px-off)/sc;
      vec2 u=uv;for(int i=0;i<4;i++)u=uv+look*(texture2D(depth,u).r-.42);                    // near things move more than far things
      vec4 me=texture2D(photo,u)*box(u);
      float k=texture2D(trail,v).r+n(q*4.+t*.2)*.10+n(q*9.-t*.3)*.04;
      float m=smoothstep(.29,.305,k);
      if(m<=0.){gl_FragColor=me;return;}
      float ring=smoothstep(disc.z,disc.z-1.5,length(px-disc.xy));
      vec3 col=mix(vec3(.141,.220,1.),vec3(.09,.15,.86),ring);
      float hand=texture2D(depth,u).g*me.a;
      vec2 f=(px-head.xy)/head.z*vec2(1.,-1.);
      float skull=smoothstep(1.16,1.04,length(f*vec2(1.,.94)))*step(-1.,f.y);
      col=mix(col,vec3(1.),texture2D(code,u).r*box(u)*(1.-skull*(1.-hand)));
      if(dot(f,f)<2.2&&hand<.98){vec4 k3=mask(f,pose,aa);col=mix(col,k3.rgb,k3.a*(1.-hand));}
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
    const dpr = Math.min(devicePixelRatio || 1, W < 761 ? 2 : 1.5) * quality;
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

  let lx = 0, ly = 0;
  // rotation of the mask: turn, nod, then the tilt of the head in the photo
  function pose(yaw, nod, roll) {
    const [a, b, c, d, e, f] = [Math.cos(yaw), Math.sin(yaw), Math.cos(nod), Math.sin(nod), Math.cos(roll), Math.sin(roll)];
    return [a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c];
  }

  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    const dt = Math.min(now - then, 50) / 16.7; then = now;
    slow = dt > 1.7 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 45 && quality > .5) { quality -= .25; slow = 0; resize(); }
    const t = now / 1000, idle = now - moved > 2600;
    if (idle && t > 1.6) {                                     // nobody is moving: wander across the face
      const a = t * .85, fx = (x + PHOTO.faceX * s) / W, fy = 1 - (y + PHOTO.faceY * s) / H;
      to = [fx + Math.sin(a) * 430 * s / W, fy + Math.sin(a * 1.7 + .6) * 330 * s / H];
      if (!from || Math.hypot(to[0] - from[0], to[1] - from[1]) > .12) from = to;
    }
    // look towards the pointer, or sway a little when nobody is there
    const gx = idle || !to ? Math.sin(t * .7) * .55 : clamp1((to[0] * W - x - PHOTO.faceX * s) / (W * .5)), gy = idle || !to ? Math.cos(t * .53) * .4 : clamp1((to[1] - .5) * 2);
    lx += (gx - lx) * Math.min(1, .07 * dt); ly += (gy - ly) * Math.min(1, .07 * dt);
    hero.style.setProperty('--px', `${lx * -14}px`); hero.style.setProperty('--py', `${ly * 9}px`);
    const [src, dst] = bufs;
    gl.useProgram(trail.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, TW, TH);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.t);
    gl.uniform1i(trail.u('last'), 0);
    gl.uniform2fv(trail.u('a'), from || [-9, -9]); gl.uniform2fv(trail.u('b'), to || [-9, -9]);
    gl.uniform1f(trail.u('ratio'), W / H); gl.uniform1f(trail.u('t'), t);
    gl.uniform1f(trail.u('size'), (W < 761 ? 560 : 470) * s / H); gl.uniform1f(trail.u('ink'), to ? 1 : 0); gl.uniform1f(trail.u('fade'), .0062 * dt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    from = to; bufs.reverse();

    gl.useProgram(draw.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, bufs[0].t); gl.uniform1i(draw.u('trail'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pics[0]); gl.uniform1i(draw.u('code'), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, pics[1]); gl.uniform1i(draw.u('photo'), 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, pics[2]); gl.uniform1i(draw.u('depth'), 3);
    gl.uniform2f(draw.u('look'), lx * -.024, ly * .020);
    const mx = x + PHOTO.maskX * s + lx * 7, my = y + PHOTO.maskY * s - ly * 5;
    gl.uniform3f(draw.u('head'), mx, my, PHOTO.mask * s); gl.uniform1f(draw.u('aa'), 1.6 / (PHOTO.mask * s));
    gl.uniformMatrix3fv(draw.u('pose'), false, pose(.20 - lx * .36, .04 - ly * .22, -.22));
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
  addEventListener('scroll', () => { visible = scrollY < H * .98; start(); }, { passive: true });
  document.addEventListener('visibilitychange', start);
})();

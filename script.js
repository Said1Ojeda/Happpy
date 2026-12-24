// Configuracion
// Cambia aqui las rutas de las fotos y los mensajes
const CONFIG = {
  fotos: {
    carta: './assets/carta-2022.jpg',
    foto1: './assets/foto-1.jpg',
    foto2: './assets/foto-2.jpg',
    foto3: './assets/foto-3.jpg'
  },
  gracias: [
    'Por escucharme cuando mi cabeza no para.',
    'Por las llamadas que arreglan cualquier día.',
    'Por seguir siendo tú desde los 16.',
    'Por quedarte cuando todo lo demás se movía.',
    'Por ser mi lugar seguro, aunque sea por chat.'
  ],
  graciasFinal: 'Mira la forma que tienen juntas. Siempre fuiste tú.',
  deseo: 'Cinco estrellas fugaces, una por cada año. El deseo no me lo cuentes, solo guárdalo.'
}

const $ = id => document.getElementById(id)
const raiz = document.documentElement
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
const espera = ms => new Promise(r => setTimeout(r, quieto ? ms * .4 : ms))
const limita = (v, a, b) => Math.min(b, Math.max(a, v))

// Fotos
document.querySelectorAll('[data-foto]').forEach(img => {
  img.decoding = 'async'
  img.src = CONFIG.fotos[img.dataset.foto]
})

// Cielo
const lienzo = $('cielo')
const ctx = lienzo.getContext('2d')
let W = 0, H = 0, estrellas = [], fugaces = [], letras = []
let luz = .22, luzMeta = .22
const mano = { x: 0, y: 0, mx: 0, my: 0, tx: -999, ty: -999, fuerza: 0 }

function halo(color) {
  const c = document.createElement('canvas')
  c.width = c.height = 48
  const g = c.getContext('2d')
  const r = g.createRadialGradient(24, 24, 0, 24, 24, 24)
  r.addColorStop(0, `rgba(${color},1)`)
  r.addColorStop(.12, `rgba(${color},.75)`)
  r.addColorStop(.35, `rgba(${color},.16)`)
  r.addColorStop(1, `rgba(${color},0)`)
  g.fillStyle = r
  g.fillRect(0, 0, 48, 48)
  return c
}
const brillo = [halo('245,242,235'), halo('232,200,110')]

function medir() {
  const dpr = Math.min(devicePixelRatio || 1, 2)
  const w = innerWidth, h = lienzo.clientHeight || innerHeight
  if (w === W && Math.abs(h - H) < 2) return
  const nuevo = w !== W || !estrellas.length
  W = w
  H = h
  lienzo.width = W * dpr
  lienzo.height = H * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (!nuevo) return
  const n = Math.round(limita(W * H / 3600, 95, 300))
  estrellas = Array.from({ length: n }, () => {
    const z = Math.random() ** 2.2
    return { x: Math.random(), y: Math.random(), z, r: .5 + z * 1.2, f: Math.random() * 6.28, v: .4 + Math.random() * 1.1, oro: Math.random() < .14 ? 1 : 0 }
  })
}

// Escribe con estrellas usando los puntos de la carta
function escribir(img, puntos) {
  if (img.classList.contains('escrita')) return
  img.classList.add('escrita')
  if (quieto) return
  const granos = []
  for (let i = 0; i < puntos.length; i += 2) {
    const x = puntos[i] / 1000, y = puntos[i + 1] / 1000
    granos.push({
      x, y,
      ox: Math.random() * W, oy: Math.random() * H,
      d: x * 1.5 + Math.random() * .5,
      t: 1.5 + Math.random() * .7,
      c: (Math.random() - .5) * 190,
      f: Math.random() * 6.28,
      s: .8 + Math.random() * .9,
      queda: Math.random() < .13
    })
  }
  letras.push({ img, granos, t0: performance.now() })
}

function lanzarFugaz(x, y, largo = 1) {
  const a = 2.55 + Math.random() * .25
  const v = (W + H) * .55
  fugaces.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, vida: 1.25 * largo })
}

let antes = 0
function pintar(ahora) {
  requestAnimationFrame(pintar)
  if (document.hidden) return
  const dt = Math.min(.05, (ahora - antes) / 1000)
  antes = ahora
  const s = ahora / 1000
  const sy = scrollY
  luz += (luzMeta - luz) * dt * 1.1
  mano.x += (mano.mx - mano.x) * dt * 2.5
  mano.y += (mano.my - mano.y) * dt * 2.5
  mano.fuerza *= 1 - dt * 1.1
  ctx.clearRect(0, 0, W, H)

  for (const e of estrellas) {
    let x = e.x * W + mano.x * e.z * 34
    let y = ((e.y * H - sy * (.03 + e.z * .13) + mano.y * e.z * 26) % H + H) % H
    let a = (.3 + e.z * .6) * (.72 + .28 * Math.sin(s * e.v + e.f)) * luz
    if (mano.fuerza > .02) {
      const dx = x - mano.tx, dy = y - mano.ty
      const d = Math.hypot(dx, dy) || 1
      if (d < 170) {
        const k = (1 - d / 170) * mano.fuerza
        x += dx / d * k * 24
        y += dy / d * k * 24
        a = Math.min(1, a + k * .7)
      }
    }
    ctx.globalAlpha = a
    const t = e.r * 7
    ctx.drawImage(brillo[e.oro], x - t / 2, y - t / 2, t, t)
  }

  for (const l of letras) {
    const c = l.img.getBoundingClientRect()
    if (c.bottom < -80 || c.top > H + 80) continue
    const t = (ahora - l.t0) / 1000
    ctx.fillStyle = '#ffeebb'
    for (const g of l.granos) {
      const k = limita((t - g.d) / g.t, 0, 1)
      if (t > 5.2 && !g.queda) continue
      const u = 1 - (1 - k) ** 3
      const arco = Math.sin(u * Math.PI) * g.c
      const x = g.ox + (c.left + g.x * c.width - g.ox) * u + arco * .5
      const y = g.oy + (c.top + g.y * c.height - g.oy) * u + arco
      let a = .25 + .75 * k
      if (t < .7) a *= t / .7
      if (t > 3.8) a *= g.queda ? .35 + .65 * Math.abs(Math.sin(s * 1.1 + g.f)) : limita((5.2 - t) / 1.4, 0, 1)
      ctx.globalAlpha = a
      ctx.fillRect(x - g.s / 2, y - g.s / 2, g.s, g.s)
      if (g.queda) ctx.drawImage(brillo[1], x - 5, y - 5, 10, 10)
    }
  }

  fugaces = fugaces.filter(f => f.t < f.vida)
  for (const f of fugaces) {
    f.t += dt
    const k = f.t / f.vida
    const x = f.x + f.vx * f.t, y = f.y + f.vy * f.t
    const cx = x - f.vx * .2 * Math.min(1, k * 4), cy = y - f.vy * .2 * Math.min(1, k * 4)
    const g = ctx.createLinearGradient(x, y, cx, cy)
    g.addColorStop(0, 'rgba(255,246,216,1)')
    g.addColorStop(.3, 'rgba(212,175,55,.5)')
    g.addColorStop(1, 'rgba(212,175,55,0)')
    ctx.globalAlpha = Math.sin(Math.min(1, k * 1.15) * Math.PI) ** .6 || 0
    ctx.strokeStyle = g
    ctx.lineWidth = 1.8
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(cx, cy)
    ctx.stroke()
    ctx.drawImage(brillo[0], x - 13, y - 13, 26, 26)
  }
  ctx.globalAlpha = 1
}

addEventListener('resize', medir)
addEventListener('pointermove', e => {
  mano.mx = (e.clientX / W - .5) * -2
  mano.my = (e.clientY / H - .5) * -2
  mano.tx = e.clientX
  mano.ty = e.clientY
  mano.fuerza = Math.max(mano.fuerza, .55)
}, { passive: true })
addEventListener('pointerdown', e => {
  mano.tx = e.clientX
  mano.ty = e.clientY
  mano.fuerza = 1
}, { passive: true })
medir()
if (quieto) luz = luzMeta
requestAnimationFrame(pintar)

// Cajita de musica
let audio = null, salida = null, suena = true
function prepararAudio() {
  if (audio) return
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return
  audio = new Audio()
  salida = audio.createGain()
  salida.gain.value = suena ? .5 : 0
  const eco = audio.createDelay(1), vuelta = audio.createGain(), tono = audio.createBiquadFilter()
  eco.delayTime.value = .34
  vuelta.gain.value = .32
  tono.type = 'lowpass'
  tono.frequency.value = 2200
  salida.connect(audio.destination)
  salida.connect(eco)
  eco.connect(tono)
  tono.connect(vuelta)
  vuelta.connect(eco)
  tono.connect(audio.destination)
}
function nota(midi, cuando = 0, fuerza = .2, dura = 1.9) {
  if (!audio) return
  const t = audio.currentTime + cuando + .02
  const f = 440 * 2 ** ((midi - 69) / 12)
  for (const [mult, vol, cola] of [[1, 1, 1], [2, .32, .6], [4.02, .1, .25]]) {
    const o = audio.createOscillator(), g = audio.createGain()
    o.frequency.value = f * mult
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(fuerza * vol, t + .008)
    g.gain.exponentialRampToValueAtTime(.0001, t + dura * cola)
    o.connect(g).connect(salida)
    o.start(t)
    o.stop(t + dura * cola + .05)
  }
}
$('sonido').addEventListener('click', () => {
  suena = !suena
  $('sonido').setAttribute('aria-pressed', suena)
  prepararAudio()
  if (salida) salida.gain.setTargetAtTime(suena ? .5 : 0, audio.currentTime, .05)
  if (suena) nota(84)
})

// Entrada
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
$('encender').addEventListener('click', () => {
  scrollTo(0, 0)
  prepararAudio()
  if (audio && audio.state === 'suspended') audio.resume()
  raiz.classList.remove('cerrado')
  luzMeta = 1
  escribir($('letra-estrellita'), LETRAS.estrellita)
  ;[60, 67, 72, 76, 79, 84, 88].forEach((n, i) => nota(n, .3 + i * .36, .15, 3))
  alMover()
})

// Texto que se prende al bajar
const prende = $('prende')
const palabras = prende.textContent.trim().split(/\s+/)
prende.textContent = ''
palabras.forEach((p, i) => {
  const s = document.createElement('span')
  s.textContent = p
  prende.append(s, i < palabras.length - 1 ? ' ' : '')
})
const trozos = [...prende.children]

// Linea de tiempo con la Osa Mayor
const OSA = [[6, 50], [24, 25], [38, 29], [53, 35], [57, 58], [87, 60], [91, 25]]
const anios = $('anios'), osa = $('osa'), edad = $('edad')
const momentos = [...$('momentos').children]
const pasos = [0]
OSA.concat([OSA[3]]).reduce((a, b) => {
  pasos.push(pasos[pasos.length - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  return b
})
const total = pasos[pasos.length - 1]
const astros = OSA.map(([x, y], i) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'astro'
  b.style.left = x + '%'
  b.style.top = y / .64 + '%'
  b.setAttribute('aria-label', 'Ir a los ' + (16 + i))
  b.addEventListener('click', () => {
    const alto = anios.offsetHeight - innerHeight
    scrollTo({ top: anios.offsetTop + alto * (i + .4) / 7, behavior: quieto ? 'auto' : 'smooth' })
  })
  osa.append(b)
  return b
})
let actual = -1
function ponerEdad(i) {
  if (i === actual) return
  actual = i
  edad.textContent = 16 + i
  momentos.forEach((m, k) => m.classList.toggle('ahora', k === i))
  astros.forEach((a, k) => {
    a.classList.toggle('si', k <= i)
    a.classList.toggle('ahora', k === i)
    a.classList.toggle('sigue', k === i + 1)
  })
}

// Todo lo que depende del scroll
const fotos = [...document.querySelectorAll('.foto')]
let pendiente = false
function alMover() {
  if (pendiente) return
  pendiente = true
  requestAnimationFrame(() => {
    pendiente = false
    const alto = innerHeight
    const p = prende.getBoundingClientRect()
    if (p.bottom > -alto && p.top < alto * 1.2) {
      const k = limita((alto * .82 - p.top) / (p.height + alto * .3), 0, 1)
      trozos.forEach((t, i) => t.classList.toggle('si', i < k * trozos.length + .001 && k > 0))
    }
    const a = anios.getBoundingClientRect()
    if (a.bottom > 0 && a.top < alto) {
      const k = limita(-a.top / (a.height - alto), 0, .9999)
      const i = Math.floor(k * 7)
      const dentro = limita((k * 7 - i - .55) / .45, 0, 1)
      osa.style.setProperty('--p', ((pasos[i] + (pasos[i + 1] - pasos[i]) * dentro) / total).toFixed(4))
      ponerEdad(i)
    }
    if (!quieto) fotos.forEach(f => {
      const c = f.parentElement.getBoundingClientRect()
      if (c.bottom < -200 || c.top > alto + 200) return
      const centro = f.offsetTop - f.parentElement.offsetTop + f.offsetHeight / 2 + c.top - alto / 2
      f.style.setProperty('--py', (centro * f.dataset.vel).toFixed(1) + 'px')
    })
  })
}
addEventListener('scroll', alMover, { passive: true })
addEventListener('resize', alMover)
ponerEdad(0)

// Fotos que se voltean
const conMouse = matchMedia('(hover: hover) and (pointer: fine)').matches
fotos.forEach((f, i) => {
  f.addEventListener('click', () => {
    const vuelta = f.getAttribute('aria-pressed') !== 'true'
    f.setAttribute('aria-pressed', vuelta)
    f.querySelector('.toca').textContent = vuelta ? 'Toca para ver la foto' : 'Toca la foto'
    nota([72, 76, 79][i] + (vuelta ? 0 : -5), 0, .14)
  })
  if (!conMouse || quieto) return
  f.addEventListener('pointermove', e => {
    const c = f.getBoundingClientRect()
    f.style.setProperty('--ry', ((e.clientX - c.left) / c.width - .5) * 16 + 'deg')
    f.style.setProperty('--rx', ((e.clientY - c.top) / c.height - .5) * -10 + 'deg')
  })
  f.addEventListener('pointerleave', () => {
    f.style.setProperty('--ry', '0deg')
    f.style.setProperty('--rx', '0deg')
  })
})

// La carta
const mesa = $('mesa'), papel = $('papel')
$('sello').addEventListener('click', async () => {
  if (mesa.classList.contains('abierto')) return
  mesa.classList.add('abierto')
  nota(60, 0, .2, 3)
  nota(67, .12, .16, 3)
  await espera(850)
  const w = mesa.offsetWidth
  const chica = 'scale(.9)'
  papel.style.opacity = 1
  const sube = papel.animate([
    { transform: `translateY(${w * .27}px) ${chica}`, clipPath: 'inset(0 0 58% 0)' },
    { transform: `translateY(${w * -.2}px) ${chica}`, clipPath: 'inset(0 0 20% 0)' }
  ], { duration: quieto ? 1 : 1300, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' })
  await sube.finished
  mesa.classList.add('afuera')
  if (innerWidth < 900) scrollTo({ top: mesa.getBoundingClientRect().top + scrollY - 24, behavior: quieto ? 'auto' : 'smooth' })
  papel.animate([
    { transform: `translateY(${w * -.2}px) ${chica}`, clipPath: 'inset(0 0 20% 0)' },
    { transform: 'none', clipPath: 'inset(0 0 0% 0)' }
  ], { duration: quieto ? 1 : 1500, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' })
  await espera(1300)
  const lineas = [...document.querySelectorAll('.lectura .linea')]
  for (let i = 0; i < 3; i++) {
    lineas[i].classList.add('si')
    papel.dataset.foco = i + 1
    nota([72, 76, 79][i], .1, .13, 3)
    await espera(2100)
  }
  papel.disabled = false
  lineas[3].classList.add('si')
  await espera(900)
  lineas[4].classList.add('si')
})

// Visor con zoom
const visor = $('visor'), hoja = $('lienzo'), grande = hoja.querySelector('img')
const vista = { z: 1, x: 0, y: 0 }
const dedos = new Map()
let base = null, movio = false
function aplicar() {
  vista.z = limita(vista.z, 1, 4)
  const mx = Math.max(0, (grande.offsetWidth * vista.z - innerWidth) / 2 + 30)
  const my = Math.max(0, (grande.offsetHeight * vista.z - hoja.clientHeight) / 2 + 70)
  vista.x = vista.z === 1 ? 0 : limita(vista.x, -mx, mx)
  vista.y = vista.z === 1 ? 0 : limita(vista.y, -my, my)
  grande.style.transform = `translate(${vista.x}px,${vista.y}px) scale(${vista.z})`
  $('visor-pista').style.opacity = vista.z > 1 ? 0 : 1
  hoja.style.cursor = vista.z > 1 ? 'grab' : 'zoom-in'
}
function acercar(z, px, py) {
  const cx = px - hoja.clientWidth / 2, cy = py - hoja.offsetTop - hoja.clientHeight / 2
  const k = limita(z, 1, 4) / vista.z
  vista.x = cx - (cx - vista.x) * k
  vista.y = cy - (cy - vista.y) * k
  vista.z *= k
  aplicar()
}
function abrirVisor() {
  vista.z = 1
  aplicar()
  visor.showModal()
  raiz.style.overflow = 'hidden'
}
papel.addEventListener('click', abrirVisor)
$('ampliar').addEventListener('click', abrirVisor)
$('cerrar').addEventListener('click', () => visor.close())
visor.addEventListener('close', () => {
  raiz.style.overflow = ''
  dedos.clear()
})
const pareja = () => {
  const [a, b] = [...dedos.values()]
  return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}
hoja.addEventListener('pointerdown', e => {
  if (!dedos.size) movio = false
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, ix: e.clientX, iy: e.clientY })
  hoja.setPointerCapture(e.pointerId)
  grande.style.transition = 'none'
  if (dedos.size === 2) {
    base = pareja()
    movio = true
  }
})
hoja.addEventListener('pointermove', e => {
  const d = dedos.get(e.pointerId)
  if (!d) return
  const dx = e.clientX - d.x, dy = e.clientY - d.y
  d.x = e.clientX
  d.y = e.clientY
  if (Math.hypot(d.x - d.ix, d.y - d.iy) > 8) movio = true
  if (dedos.size === 2) {
    const p = pareja()
    vista.x += p.x - base.x
    vista.y += p.y - base.y
    acercar(vista.z * p.d / base.d, p.x, p.y)
    base = p
  } else if (dedos.size === 1 && vista.z > 1) {
    vista.x += dx
    vista.y += dy
    aplicar()
  }
})
function soltar(e) {
  if (!dedos.delete(e.pointerId) || dedos.size) return
  if (movio || e.type === 'pointercancel') return
  grande.style.transition = 'transform .45s cubic-bezier(.22,.8,.24,1)'
  acercar(vista.z > 1 ? 1 : 2.2, e.clientX, e.clientY)
}
hoja.addEventListener('pointerup', soltar)
hoja.addEventListener('pointercancel', soltar)
hoja.addEventListener('wheel', e => {
  e.preventDefault()
  grande.style.transition = 'none'
  acercar(vista.z * Math.exp(-e.deltaY * .0022), e.clientX, e.clientY)
}, { passive: false })

// Las cinco estrellas
const caja = $('constelacion'), figura = $('figura'), mensaje = $('mensaje')
const punto = (i, r) => {
  const a = -Math.PI / 2 + i * Math.PI / 5
  return [50 + Math.cos(a) * r, 53 + Math.sin(a) * r]
}
const vertices = Array.from({ length: 10 }, (_, i) => punto(i, i % 2 ? 19 : 46))
const trazo = (v, cierra) => 'M' + v.map(p => p.map(n => n.toFixed(2)).join(' ')).join('L') + (cierra ? 'Z' : '')
figura.innerHTML = `<path class="relleno" d="${trazo(vertices, true)}"/>` +
  [0, 1, 2, 3, 4].map(i => `<path class="lado" pathLength="1" d="${trazo([vertices[i * 2], vertices[i * 2 + 1], vertices[(i * 2 + 2) % 10]])}"/>`).join('')
const lados = [...figura.querySelectorAll('.lado')]
const prendidas = new Set()
let turno = 0
function guiar() {
  const puntas = [...caja.querySelectorAll('.punta')]
  const falta = puntas.findIndex((p, i) => !prendidas.has(i))
  const n = 5 - prendidas.size
  puntas.forEach((p, i) => p.classList.toggle('sigue', i === falta))
  $('gracias-pista').classList.toggle('lista', !n)
  $('gracias-pista').textContent = !n ? 'Las cinco están encendidas' : n === 5 ? 'Toca la estrella que brilla' : n === 1 ? 'Falta una, tócala' : `Faltan ${n}, toca la siguiente`
}
async function decir(texto) {
  const mio = ++turno
  mensaje.classList.add('cambia')
  await espera(350)
  if (mio !== turno) return
  mensaje.textContent = texto
  mensaje.classList.remove('cambia')
}
CONFIG.gracias.slice(0, 5).forEach((texto, i) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'punta'
  b.style.left = vertices[i * 2][0] + '%'
  b.style.top = vertices[i * 2][1] + '%'
  b.style.setProperty('--d', -i * .7 + 's')
  b.setAttribute('aria-label', 'Estrella ' + (i + 1) + ' de 5')
  b.innerHTML = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0-12Q1.4-1.4 12 0 1.4 1.4 0 12-1.4 1.4-12 0-1.4-1.4 0-12Z"/></svg>'
  b.addEventListener('click', async () => {
    const nueva = !prendidas.has(i)
    prendidas.add(i)
    b.classList.add('si')
    guiar()
    nota([72, 76, 79, 83, 86][i], 0, .2, 2.6)
    lados.forEach((l, k) => l.classList.toggle('si', prendidas.has(k) && prendidas.has((k + 1) % 5)))
    decir(texto)
    if (!nueva || prendidas.size < 5) return
    const mio = turno
    await espera(3400)
    caja.classList.add('completa')
    ;[60, 67, 72, 76, 79, 84].forEach((n, k) => nota(n, k * .13, .14, 3.4))
    if (mio === turno) decir(CONFIG.graciasFinal)
  })
  caja.append(b)
})
guiar()

// Cierre escrito con estrellas
new IntersectionObserver((v, o) => {
  if (!v[0].isIntersecting) return
  o.disconnect()
  escribir($('letra-contigo'), LETRAS.contigo)
}, { threshold: .55 }).observe($('letra-contigo').parentElement)

// Pedir un deseo con el feliz cumpleanos en cajita de musica
const CUMPLE = [[67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2], [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2], [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 1.5], [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3]]
const BAJO = [[1, 48], [4, 55], [7, 55], [10, 48], [13, 48], [16, 53], [19, 48], [21, 55], [22, 48]]
let pidiendo = false
$('deseo').addEventListener('click', async () => {
  if (pidiendo) return
  pidiendo = true
  prepararAudio()
  const pulso = .5
  let t = 0
  CUMPLE.forEach(([n, d]) => {
    nota(n + 12, t * pulso, .17, 2)
    t += d
  })
  BAJO.forEach(([b, n]) => nota(n + 12, b * pulso, .1, 2.4))
  if (!quieto) for (let i = 0; i < 5; i++) setTimeout(() => lanzarFugaz(W * (.55 + Math.random() * .6), H * (Math.random() * .35 - .05)), i * 620)
  await espera(1600)
  $('deseo-nota').textContent = CONFIG.deseo
  $('deseo-nota').classList.add('si')
  await espera(t * pulso * 1000)
  pidiendo = false
})

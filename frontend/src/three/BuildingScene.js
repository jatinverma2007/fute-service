/**
 * Cedar Heights massing model (Three.js, no React).
 *
 * The model acts out the product: it cycles between the two brief versions from the assessment.
 *   v1  entrance podium in limestone, clubhouse 1,200 sqm
 *   v2  entrance podium in terracotta, clubhouse 1,350 sqm (12.5% wider)
 *
 * Rendering is on demand: frames are drawn only while something moves, the loop pauses when the
 * canvas is off-screen or the tab is hidden, and everything is disposed on teardown.
 */
import {
  ACESFilmicToneMapping, BoxGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, EdgesGeometry, Group,
  HemisphereLight, InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, Object3D,
  PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three'
import gsap from 'gsap'

const C = {
  limestone: new Color('#D8CFBF'),
  terracotta: new Color('#B5603C'),
  tower: new Color('#F2ECE0'),
  plinth: new Color('#E9E1CF'),
  line: new Color('#1F3A2E'),
  tree: new Color('#2F5A45'),
  water: new Color('#C9D3CB'),
}

export function createBuildingScene(canvas, { reducedMotion = false, mobile = false, onPhase = () => {} } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75))
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = !mobile
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const camera = new PerspectiveCamera(28, 1, 0.1, 200)
  camera.position.set(17, 13.5, 19)
  camera.lookAt(0, 2.2, 0)

  scene.add(new HemisphereLight('#FFF8EC', '#3A4A40', 1.15))
  const sun = new DirectionalLight('#FFF3E0', 2.1)
  sun.position.set(-9, 16, 10)
  sun.castShadow = !mobile
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 })
  sun.shadow.bias = -0.0008
  scene.add(sun)

  const disposables = []
  const track = (x) => { disposables.push(x); return x }
  const lineMat = track(new LineBasicMaterial({ color: C.line, transparent: true, opacity: 0.38 }))

  /** Box with crisp architectural edges. */
  function block(w, h, d, material, { x = 0, y = 0, z = 0, edges = true } = {}) {
    const g = track(new BoxGeometry(w, h, d))
    const m = new Mesh(g, material)
    m.position.set(x, y + h / 2, z)
    m.castShadow = m.receiveShadow = true
    if (edges) m.add(new LineSegments(track(new EdgesGeometry(g)), lineMat))
    return m
  }

  const model = new Group()
  scene.add(model)

  // Site plinth and a reflecting pool
  const plinthMat = track(new MeshStandardMaterial({ color: C.plinth, roughness: 0.95 }))
  model.add(block(16, 0.35, 11, plinthMat, { y: -0.35 }))
  const pool = block(3.2, 0.02, 1.6, track(new MeshStandardMaterial({ color: C.water, roughness: 0.25, metalness: 0.1 })), { x: -4.8, z: 3.4, edges: false })
  model.add(pool)

  // Residential towers: stacked floor slabs so each storey reads as a line
  const towerMat = track(new MeshStandardMaterial({ color: C.tower, roughness: 0.85 }))
  const floor = 0.42
  function tower(x, z, floors, w = 3, d = 3) {
    const g = new Group()
    for (let i = 0; i < floors; i++) g.add(block(w, floor, d, towerMat, { x, z, y: 1.25 + i * floor }))
    g.add(block(w * 0.55, 0.5, d * 0.55, towerMat, { x, z, y: 1.25 + floors * floor })) // plant room
    return g
  }
  model.add(tower(-3.4, -1.6, 15))
  model.add(tower(1.4, -2.6, 11))

  // Entrance podium: the facade material that changes between versions
  const facadeMat = track(new MeshStandardMaterial({ color: C.limestone.clone(), roughness: 0.8 }))
  model.add(block(8.6, 1.25, 3.4, facadeMat, { x: -1, z: 1.2 }))
  // Entrance canopy
  model.add(block(2.2, 0.12, 0.9, towerMat, { x: -1, z: 3.25, y: 0.95 }))

  // Clubhouse: grows from 1,200 to 1,350 sqm (12.5% along its length)
  const clubMat = track(new MeshStandardMaterial({ color: new Color('#F7F2E8'), roughness: 0.8 }))
  const clubhouse = new Group()
  const clubBody = block(3.6, 1.05, 2.4, clubMat)
  clubBody.position.x = 1.8 // anchor the left edge so it extends to the right
  clubhouse.add(clubBody)
  clubhouse.position.set(3.2, 0, 2.2)
  model.add(clubhouse)

  // Trees (instanced): landscape context, cheap to draw
  const trunkGeo = track(new CylinderGeometry(0.05, 0.07, 0.4, 6))
  const crownGeo = track(new ConeGeometry(0.42, 1.1, 7))
  const treeMat = track(new MeshStandardMaterial({ color: C.tree, roughness: 1 }))
  const trunkMat = track(new MeshStandardMaterial({ color: '#5A4A3A', roughness: 1 }))
  const spots = [[-7, 4.4], [-6.2, -3.8], [-7.2, -1], [6.8, -3.6], [7.1, -0.8], [5.6, 4.6], [-2.6, 4.6], [0.6, 4.7]]
  const trunks = new InstancedMesh(trunkGeo, trunkMat, spots.length)
  const crowns = new InstancedMesh(crownGeo, treeMat, spots.length)
  const o = new Object3D()
  spots.forEach(([x, z], i) => {
    const s = 0.8 + ((i * 37) % 5) / 10
    o.position.set(x, 0.2 * s, z); o.scale.setScalar(s); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix)
    o.position.set(x, 0.4 * s + 0.55 * s, z); o.updateMatrix(); crowns.setMatrixAt(i, o.matrix)
  })
  crowns.castShadow = true
  model.add(trunks, crowns)

  // ── version state ──────────────────────────────────────────
  const state = { t: 0 } // 0 = v1, 1 = v2
  let lastPhase = -1
  function applyState() {
    facadeMat.color.copy(C.limestone).lerp(C.terracotta, state.t)
    clubhouse.scale.x = 1 + 0.125 * state.t
    const phase = state.t > 0.5 ? 2 : 1
    if (phase !== lastPhase) { lastPhase = phase; onPhase(phase) }
  }

  // ── sizing ─────────────────────────────────────────────────
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    requestRender()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)

  // ── on-demand render loop ──────────────────────────────────
  let raf = 0, visible = true, needsFrame = true
  let tl = null
  const pointer = { x: 0, y: 0 }
  const rot = { x: 0, y: 0 }
  const clockStart = performance.now()

  function frame() {
    raf = 0
    if (!visible) return
    const elapsed = (performance.now() - clockStart) / 1000
    const targetY = reducedMotion ? 0 : Math.sin(elapsed * 0.12) * 0.22 + pointer.x * 0.18
    const targetX = reducedMotion ? 0 : pointer.y * 0.05
    rot.y += (targetY - rot.y) * 0.06
    rot.x += (targetX - rot.x) * 0.06
    model.rotation.set(rot.x, rot.y - 0.18, 0)
    applyState()
    renderer.render(scene, camera)
    // keep drawing only while motion is allowed; otherwise render once per request
    if (!reducedMotion || needsFrame) { needsFrame = false; if (!reducedMotion) raf = requestAnimationFrame(frame) }
  }
  function requestRender() { needsFrame = true; if (!raf && visible) raf = requestAnimationFrame(frame) }

  const onPointer = (e) => {
    const r = canvas.getBoundingClientRect()
    pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2
    pointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2
  }
  if (!reducedMotion) window.addEventListener('pointermove', onPointer, { passive: true })

  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting && !document.hidden; visible ? (tl?.resume(), requestRender()) : tl?.pause() })
  io.observe(canvas)
  const onVis = () => { visible = !document.hidden; visible ? (tl?.resume(), requestRender()) : tl?.pause() }
  document.addEventListener('visibilitychange', onVis)

  // GSAP drives the version change: hold v1, morph, hold v2, morph back
  if (reducedMotion) {
    state.t = 1 // still frame shows the approved revision
  } else {
    tl = gsap.timeline({ repeat: -1, repeatDelay: 2.6, yoyo: true, delay: 1.4 })
    tl.to(state, { t: 1, duration: 1.6, ease: 'power2.inOut', onUpdate: requestRender })
  }

  // Compile shaders off the main thread where the GPU driver supports it, then draw the first frame.
  // This keeps the page responsive instead of freezing for a few hundred milliseconds.
  let disposed = false
  const firstFrame = () => { if (!disposed) { resize(); requestRender() } }
  if (renderer.compileAsync) renderer.compileAsync(scene, camera).then(firstFrame, firstFrame)
  else firstFrame()

  return {
    dispose() {
      disposed = true
      tl?.kill()
      cancelAnimationFrame(raf)
      ro.disconnect(); io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('pointermove', onPointer)
      trunks.dispose(); crowns.dispose()
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      renderer.forceContextLoss?.()
    },
  }
}

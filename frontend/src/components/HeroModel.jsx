import { useEffect, useRef, useState } from 'react'
import { motionReduced, usePrefs } from '../prefs'

function webglAvailable() {
  if (new URLSearchParams(window.location.search).get('webgl') === '0') return false // test hook
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch { return false }
}

/** Still drawing of the same massing (v2), shown before the 3D scene loads and whenever WebGL is unavailable. */
function StaticModel() {
  return (
    <svg viewBox="0 0 520 360" className="w-full h-full" aria-hidden="true" focusable="false">
      <g stroke="#1F3A2E" strokeOpacity=".45" strokeWidth="1" strokeLinejoin="round">
        {/* plinth */}
        <path d="M40 250 L260 330 L490 245 L270 170 Z" fill="#E9E1CF" />
        <path d="M40 250 L40 258 L260 338 L260 330 Z M260 330 L260 338 L490 253 L490 245 Z" fill="#D9CFBB" />
        {/* tall tower */}
        <path d="M120 200 L170 218 L170 40 L120 22 Z" fill="#EDE6D8" />
        <path d="M170 218 L215 202 L215 24 L170 40 Z" fill="#F7F2E8" />
        <path d="M120 22 L170 40 L215 24 L165 6 Z" fill="#FBF8F1" />
        {Array.from({ length: 14 }, (_, i) => <path key={`a${i}`} d={`M120 ${34 + i * 12} L170 ${52 + i * 12} L215 ${36 + i * 12}`} fill="none" strokeOpacity=".25" />)}
        {/* second tower */}
        <path d="M232 170 L278 186 L278 70 L232 54 Z" fill="#EDE6D8" />
        <path d="M278 186 L320 171 L320 55 L278 70 Z" fill="#F7F2E8" />
        <path d="M232 54 L278 70 L320 55 L274 39 Z" fill="#FBF8F1" />
        {Array.from({ length: 9 }, (_, i) => <path key={`b${i}`} d={`M232 ${66 + i * 12} L278 ${82 + i * 12} L320 ${67 + i * 12}`} fill="none" strokeOpacity=".25" />)}
        {/* terracotta podium */}
        <path d="M95 232 L215 276 L215 252 L95 208 Z" fill="#B5603C" />
        <path d="M215 276 L300 245 L300 221 L215 252 Z" fill="#9E5232" />
        <path d="M95 208 L215 252 L300 221 L180 177 Z" fill="#C9805F" />
        {/* clubhouse, extended */}
        <path d="M330 262 L400 287 L400 268 L330 243 Z" fill="#EDE6D8" />
        <path d="M400 287 L448 270 L448 251 L400 268 Z" fill="#F7F2E8" />
        <path d="M330 243 L400 268 L448 251 L378 226 Z" fill="#FBF8F1" />
      </g>
      {[[70, 250], [100, 280], [440, 220], [460, 250], [380, 300]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} l9 -26 l9 26 z`} fill="#2F5A45" />
      ))}
    </svg>
  )
}

const VERSIONS = {
  1: { label: 'Version 1', facade: 'Limestone', club: '1,200 sqm' },
  2: { label: 'Version 2', facade: 'Terracotta', club: '1,350 sqm' },
}

export default function HeroModel({ className = '' }) {
  const prefs = usePrefs()
  const canvasRef = useRef(null)
  const [mode, setMode] = useState('static') // static | loading | live | failed
  const [phase, setPhase] = useState(2)
  const reduced = motionReduced(prefs)
  // Phones and tablets get the still drawing: it saves battery and keeps the page responsive on slower CPUs.
  const wideScreen = typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px) and (pointer: fine)').matches
  const wanted = prefs.model3d !== 'off' && wideScreen

  useEffect(() => {
    if (!wanted || !webglAvailable()) { setMode('static'); setPhase(2); return }
    let scene = null, cancelled = false
    setMode('loading')
    const start = () => import('../three/BuildingScene').then(({ createBuildingScene }) => {
      if (cancelled || !canvasRef.current) return
      try {
        scene = createBuildingScene(canvasRef.current, {
          reducedMotion: reduced,
          mobile: window.matchMedia('(max-width: 767px)').matches,
          onPhase: (p) => !cancelled && setPhase(p),
        })
        setMode('live')
      } catch (err) {
        console.warn('3D model unavailable, showing the still drawing.', err)
        setMode('failed')
      }
    }).catch(() => !cancelled && setMode('failed'))
    // never compete with first paint or sign-in: wait for the page to load, then an idle moment
    let idle = null
    const schedule = () => { idle = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 600) }
    if (document.readyState === 'complete') schedule(); else window.addEventListener('load', schedule, { once: true })
    return () => {
      cancelled = true
      window.removeEventListener('load', schedule)
      if (idle !== null) window.cancelIdleCallback ? window.cancelIdleCallback(idle) : clearTimeout(idle)
      scene?.dispose()
    }
  }, [wanted, reduced])

  const v = VERSIONS[phase]
  const live = mode === 'live'
  return (
    <figure className={`relative ${className}`}>
      <div className="relative w-full aspect-[13/9]">
        <div className={`absolute inset-0 transition-opacity duration-700 ${live ? 'opacity-0' : 'opacity-100'}`}><StaticModel /></div>
        {wanted && mode !== 'static' && mode !== 'failed' && (
          <canvas ref={canvasRef} aria-hidden="true" className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${live ? 'opacity-100' : 'opacity-0'}`} />
        )}
      </div>
      <figcaption className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[12.5px] text-ivory/80">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-gold-light">Cedar Heights · {v.label}</span>
        <span>Entrance facade <b className="font-semibold text-ivory">{v.facade}</b></span>
        <span>Clubhouse <b className="font-semibold text-ivory tnum">{v.club}</b></span>
        <span className="sr-only">
          Illustration of the Cedar Heights brief changing from version 1 to version 2: the entrance facade moves from limestone to terracotta and the clubhouse grows from 1,200 to 1,350 square metres.
        </span>
      </figcaption>
    </figure>
  )
}

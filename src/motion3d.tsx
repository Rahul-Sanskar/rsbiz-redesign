import React, { useEffect, useRef, useState } from 'react'
import {
  motion,
  useMotionValue,
  useSpring,
  useScroll,
  useTransform,
  useInView,
} from 'framer-motion'

const SPRING_TILT = { stiffness: 260, damping: 22, mass: 0.6 }
const SPRING_MAG  = { stiffness: 320, damping: 20, mass: 0.4 }
const EASE_OUT_3D = [0.22, 1, 0.36, 1] as const

const isCoarsePointer = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(pointer: coarse)').matches ||
   window.matchMedia('(prefers-reduced-motion: reduce)').matches)

/* ── 1. Top 3D luminous scroll-progress ribbon ── */
export function ScrollProgress3D() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 })
  return <motion.div className="scroll-progress-3d" style={{ scaleX }} aria-hidden="true" />
}

/* ── 2. Interactive 3D perspective tilt card with dynamic specular glare ── */
export function Tilt3D({
  children,
  className = '',
  maxTilt = 9,
  lift = 1.02,
  glare = true,
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  maxTilt?: number
  lift?: number
  glare?: boolean
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const rotateX = useSpring(rawX, SPRING_TILT)
  const rotateY = useSpring(rawY, SPRING_TILT)

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isCoarsePointer() || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    rawX.set((0.5 - py) * maxTilt * 2)
    rawY.set((px - 0.5) * maxTilt * 2)
    if (glare) {
      ref.current.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
      ref.current.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    }
  }

  const handleLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <motion.div
      className="tilt3d-stage"
      initial={{ opacity: 0, y: 28, rotateX: 10, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT_3D }}
    >
      <motion.div
        ref={ref}
        className={`tilt3d-card ${glare ? 'has-glare' : ''} ${className}`}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        whileHover={isCoarsePointer() ? undefined : { scale: lift }}
        transition={{ duration: 0.2 }}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
      >
        {children}
        {glare && <span className="tilt3d-glare" aria-hidden="true" />}
      </motion.div>
    </motion.div>
  )
}

/* ── 3. 3D depth scroll-reveal block ── */
export function Reveal3D({
  children,
  className = '',
  delay = 0,
  y = 32,
  rotateX = 9,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
  y?: number
  rotateX?: number
}) {
  return (
    <div className="reveal3d-stage">
      <motion.div
        className={className}
        initial={{ opacity: 0, y, rotateX, scale: 0.97 }}
        whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.6, delay, ease: EASE_OUT_3D }}
        style={{ transformOrigin: '50% 100%' }}
      >
        {children}
      </motion.div>
    </div>
  )
}

/* ── 4. Multi-layer 3D Hero Diorama (pointer parallax + scroll depth) ── */
export function HeroStage3D({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const rotateX = useSpring(rawX, { stiffness: 140, damping: 20 })
  const rotateY = useSpring(rawY, { stiffness: 140, damping: 20 })

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const scrollY = useTransform(scrollYProgress, [0, 1], [0, 44])
  const scrollScale = useTransform(scrollYProgress, [0, 1], [1, 0.96])

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isCoarsePointer() || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    rawX.set(-py * 14)
    rawY.set(px * 16)
  }

  const handleLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <div
      ref={ref}
      className={`hero3d-perspective ${className}`}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      <motion.div
        className="hero3d-plane"
        initial={{ opacity: 0, scale: 0.92, rotateY: -10, rotateX: 6 }}
        animate={{ opacity: 1, scale: 1, rotateY: 0, rotateX: 0 }}
        transition={{ duration: 0.75, ease: EASE_OUT_3D }}
        style={{
          rotateX,
          rotateY,
          y: scrollY,
          scale: scrollScale,
          transformStyle: 'preserve-3d',
        }}
      >
        {children}
      </motion.div>
    </div>
  )
}

/* ── 5. Inner-page 3D orbital art stage ── */
export function OrbitalArt3D({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const rotateX = useSpring(rawX, { stiffness: 180, damping: 20 })
  const rotateY = useSpring(rawY, { stiffness: 180, damping: 20 })

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isCoarsePointer() || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    rawX.set(-py * 18)
    rawY.set(px * 18)
  }

  const handleLeave = () => {
    rawX.set(0)
    rawY.set(0)
  }

  return (
    <div
      ref={ref}
      className={`orbital3d-stage ${className}`}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      <motion.div
        className="orbital3d-inner"
        initial={{ opacity: 0, scale: 0.86, rotateY: -14 }}
        animate={{ opacity: 1, scale: 1, rotateY: 0 }}
        transition={{ duration: 0.65, ease: EASE_OUT_3D }}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      >
        {children}
      </motion.div>
    </div>
  )
}

/* ── 6. Tactile magnetic wrapper for primary CTAs ── */
export function Magnetic({
  children,
  className = '',
  strength = 10,
}: {
  children: React.ReactNode
  className?: string
  strength?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const x = useSpring(mx, SPRING_MAG)
  const y = useSpring(my, SPRING_MAG)

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isCoarsePointer() || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    mx.set(((e.clientX - rect.left) / rect.width - 0.5) * strength * 2)
    my.set(((e.clientY - rect.top) / rect.height - 0.5) * strength * 2)
  }

  const handleLeave = () => {
    mx.set(0)
    my.set(0)
  }

  return (
    <motion.div
      ref={ref}
      className={`magnetic-wrap ${className}`}
      style={{ x, y }}
      whileTap={{ scale: 0.96 }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {children}
    </motion.div>
  )
}

/* ── 7. Smooth count-up metric number on viewport entry ── */
export function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.5 })
  const [val, setVal] = useState(0)

  useEffect(() => {
    if (!inView) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVal(target)
      return
    }
    let frame = 0
    const duration = 900
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setVal(Math.round(eased * target))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [inView, target])

  return (
    <span ref={ref}>
      {val}
      {suffix}
    </span>
  )
}

/* ── 8. 3D page-transition wrapper for routes ── */
export const pageTransition3D = {
  initial: { opacity: 0, y: 18, rotateX: 3, scale: 0.99 },
  animate: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    scale: 1,
    transition: { duration: 0.36, ease: EASE_OUT_3D },
  },
  exit: {
    opacity: 0,
    y: -12,
    rotateX: -2,
    scale: 0.99,
    transition: { duration: 0.2, ease: EASE_OUT_3D },
  },
}

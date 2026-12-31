import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function HomeScene() {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = container.current
    if (!host) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    host.appendChild(renderer.domElement)
    host.classList.add('scene-ready')
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50)
    camera.position.set(0, 1.1, 5.8)
    camera.lookAt(0, 0, 0)
    scene.add(new THREE.AmbientLight(0xffffff, 2))
    const light = new THREE.DirectionalLight(0xb9fff1, 3)
    light.position.set(3, 4, 5)
    scene.add(light)
    const group = new THREE.Group()
    scene.add(group)
    const geometry = new THREE.BoxGeometry(1.75, 0.12, 1.12)
    const materials = [0x4fe0c1, 0x258d9a, 0x3b667e].map(color =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.2 }),
    )
    materials.forEach((material, index) => {
      const card = new THREE.Mesh(geometry, material)
      card.position.set(index * 0.13 - 0.13, 0.32 - index * 0.33, 0)
      group.add(card)
    })
    group.rotation.set(0.2, -0.55, -0.12)
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const render = () => {
      renderer.render(scene, camera)
      if (!media.matches) {
        group.rotation.y = -0.55 + Math.sin(performance.now() / 2800) * 0.12
        frame = requestAnimationFrame(render)
      }
    }
    const resize = () => {
      const width = host.clientWidth || 280
      const height = host.clientHeight || 180
      renderer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
    }
    const motionChanged = () => {
      cancelAnimationFrame(frame)
      render()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    media.addEventListener('change', motionChanged)
    resize()
    render()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      media.removeEventListener('change', motionChanged)
      geometry.dispose()
      materials.forEach(material => material.dispose())
      renderer.dispose()
      renderer.domElement.remove()
      host.classList.remove('scene-ready')
    }
  }, [])
  return <div className="home-scene" ref={container} aria-hidden="true">
    <span className="scene-fallback">◆</span>
  </div>
}



<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const props = defineProps({
  modelUrl: { type: String, required: true },
  modelScale: { type: Number, default: 1.0 },
  modelOffsetY: { type: Number, default: 0 },
  containerWidth: { type: Number, default: 1080 },
  containerHeight: { type: Number, default: 1080 },
  facingMode: { type: String, default: 'user' }
})

const emit = defineEmits(['loaded'])

const canvasRef = ref(null)
let scene, camera, renderer, model
let animationFrameId = null

// Interaction State
const transform = ref({
  x: 0,
  y: 0,
  z: 0, // for scale/distance
  scale: 1,
  rotationY: 0
})
const touchState = ref({
  isDragging: false,
  startX: 0,
  startY: 0,
  startScale: 1,
  startDist: 0,
  startRotation: 0,
  startAngle: 0
})

function initThree() {
  if (!canvasRef.value) return

  // 1. Setup Scene
  scene = new THREE.Scene()

  // 2. Setup Camera
  // Using an OrthographicCamera or PerspectiveCamera. 
  // Let's use PerspectiveCamera so it has some depth.
  camera = new THREE.PerspectiveCamera(45, props.containerWidth / props.containerHeight, 0.1, 1000)
  camera.position.z = 10

  // 3. Setup Renderer
  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    alpha: true, // Transparent background
    antialias: true
  })
  renderer.setSize(props.containerWidth, props.containerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  // 4. Setup Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(0, 10, 10)
  scene.add(directionalLight)

  // 5. Load Model
  loadModel()

  // 6. Start Render Loop
  animate()
}

function loadModel() {
  if (!props.modelUrl) return

  const loader = new GLTFLoader()
  loader.load(
    props.modelUrl,
    (gltf) => {
      if (model) scene.remove(model)
      
      model = gltf.scene
      
      // Center the model's geometry
      const box = new THREE.Box3().setFromObject(model)
      const center = box.getCenter(new THREE.Vector3())
      
      // Normalize model size to a fixed physical size (e.g., 3 units)
      const size = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z)
      const targetSize = 3
      const scaleToFit = targetSize / (maxDim || 1)
      model.scale.set(scaleToFit, scaleToFit, scaleToFit)
      
      model.position.sub(center.multiplyScalar(scaleToFit)) // Center it

      // Add it to a container so we can scale/rotate the container easily
      const container = new THREE.Group()
      container.add(model)
      model = container
      
      scene.add(model)
      
      // Initial transform
      updateModelTransform()
      
      emit('loaded')
    },
    undefined,
    (error) => {
      console.error('Error loading 3D model:', error)
    }
  )
}

function updateModelTransform() {
  if (!model) return

  const baseScale = props.modelScale * 2 // Arbitrary base multiplier to look good initially
  
  // Apply scale
  const finalScale = baseScale * transform.value.scale
  model.scale.set(finalScale, finalScale, finalScale)

  // Apply position
  // Convert 2D pixel coordinates (drag) to 3D space roughly
  // The camera sees X from roughly -5 to 5, Y from -5 to 5 at Z=10
  const aspect = props.containerWidth / props.containerHeight
  const vFov = (camera.fov * Math.PI) / 180
  const visibleHeight = 2 * Math.tan(vFov / 2) * camera.position.z
  const visibleWidth = visibleHeight * aspect

  const normalizedX = (transform.value.x / props.containerWidth) * visibleWidth
  const normalizedY = -(transform.value.y / props.containerHeight) * visibleHeight

  // apply flip for front camera if needed
  const mirrorMultiplier = props.facingMode === 'user' ? -1 : 1

  model.position.x = normalizedX * mirrorMultiplier
  model.position.y = normalizedY + props.modelOffsetY
  model.position.z = transform.value.z

  // Apply rotation
  model.rotation.y = transform.value.rotationY * mirrorMultiplier
}

function animate() {
  animationFrameId = requestAnimationFrame(animate)
  
  if (renderer && scene && camera) {
    renderer.render(scene, camera)
  }
}

// Watchers for props that might change dynamically
watch([() => props.modelUrl, () => props.modelScale, () => props.modelOffsetY], () => {
  if (props.modelUrl) {
    loadModel()
  } else if (model) {
    scene.remove(model)
    model = null
  }
})

watch([() => props.containerWidth, () => props.containerHeight], () => {
  if (renderer && camera) {
    renderer.setSize(props.containerWidth, props.containerHeight)
    camera.aspect = props.containerWidth / props.containerHeight
    camera.updateProjectionMatrix()
    updateModelTransform()
  }
})

watch(() => props.facingMode, () => {
  updateModelTransform()
})

// --- Interaction Handlers ---

function onTouchStart(e) {
  if (e.touches.length === 1) {
    touchState.value.isDragging = true
    touchState.value.startX = e.touches[0].clientX - transform.value.x
    touchState.value.startY = e.touches[0].clientY - transform.value.y
  } else if (e.touches.length === 2) {
    touchState.value.isDragging = false
    
    // Zoom dist
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    touchState.value.startDist = Math.sqrt(dx * dx + dy * dy)
    touchState.value.startScale = transform.value.scale

    // Rotation angle
    touchState.value.startAngle = Math.atan2(dy, dx)
    touchState.value.startRotation = transform.value.rotationY
  }
}

function onTouchMove(e) {
  e.preventDefault() // prevent scrolling
  if (!model) return

  if (e.touches.length === 1 && touchState.value.isDragging) {
    // Pan (move)
    transform.value.x = e.touches[0].clientX - touchState.value.startX
    transform.value.y = e.touches[0].clientY - touchState.value.startY
    updateModelTransform()
  } else if (e.touches.length === 2) {
    // Pinch (zoom) & Rotate
    const dx = e.touches[0].clientX - e.touches[1].clientX
    const dy = e.touches[0].clientY - e.touches[1].clientY
    
    const dist = Math.sqrt(dx * dx + dy * dy)
    const scaleFactor = dist / touchState.value.startDist
    transform.value.scale = Math.max(0.2, Math.min(5, touchState.value.startScale * scaleFactor))

    const currentAngle = Math.atan2(dy, dx)
    let deltaAngle = currentAngle - touchState.value.startAngle
    
    // Normalize deltaAngle
    if (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2
    else if (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2

    transform.value.rotationY = touchState.value.startRotation + deltaAngle

    updateModelTransform()
  }
}

function onTouchEnd() {
  touchState.value.isDragging = false
}

// Expose canvas for capturing
defineExpose({
  getCanvas: () => canvasRef.value
})

onMounted(() => {
  initThree()
})

onBeforeUnmount(() => {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
  }
  if (renderer) {
    renderer.dispose()
  }
  if (scene) {
    scene.clear()
  }
})
</script>

<template>
  <div 
    class="ar-model-container absolute inset-0 z-20 touch-none"
    @touchstart="onTouchStart"
    @touchmove="onTouchMove"
    @touchend="onTouchEnd"
    @touchcancel="onTouchEnd"
  >
    <canvas 
      ref="canvasRef" 
      class="w-full h-full block"
      :class="facingMode === 'user' ? 'mirror' : ''"
    />
  </div>
</template>

<style scoped>
.mirror {
  transform: scaleX(-1);
}
</style>

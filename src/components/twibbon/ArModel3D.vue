<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { RotateCw, MoveVertical, Maximize2 } from 'lucide-vue-next'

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
  startY: 0
})

// UI Toggle
const showControls = ref(true)

// Sliders mapping
function onSliderChange() {
  updateModelTransform()
}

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
    antialias: true,
    preserveDrawingBuffer: true // CRITICAL: Allows capturing the canvas via drawImage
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
  
  // Setup DRACOLoader for compressed models
  const dracoLoader = new DRACOLoader()
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/')
  loader.setDRACOLoader(dracoLoader)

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

  // Apply rotation (slider is in degrees, so convert to radians)
  // Also multiply by mirrorMultiplier so it feels correct when flipped
  model.rotation.y = (transform.value.rotationY * Math.PI / 180) * mirrorMultiplier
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
  if (e.touches.length === 1 && e.target === canvasRef.value) {
    touchState.value.isDragging = true
    touchState.value.startX = e.touches[0].clientX - transform.value.x
    touchState.value.startY = e.touches[0].clientY - transform.value.y
  }
}

function onTouchMove(e) {
  if (!model || !touchState.value.isDragging) return

  if (e.touches.length === 1 && e.target === canvasRef.value) {
    // Pan (move)
    transform.value.x = e.touches[0].clientX - touchState.value.startX
    transform.value.y = e.touches[0].clientY - touchState.value.startY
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
    class="ar-model-container absolute inset-0 z-20 pointer-events-none"
  >
    <!-- WebGL Canvas for 3D Rendering (Capturable) -->
    <canvas 
      ref="canvasRef" 
      class="w-full h-full block pointer-events-auto touch-none"
      :class="facingMode === 'user' ? 'mirror' : ''"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @touchcancel="onTouchEnd"
    />

    <!-- Slider Controls (Overlay) -->
    <div 
      v-if="showControls"
      class="absolute right-4 top-1/2 -translate-y-1/2 bg-black/60 backdrop-blur-md border border-white/20 p-4 rounded-2xl flex flex-col gap-6 pointer-events-auto shadow-2xl z-30 w-[140px]"
    >
      <!-- Scale Slider -->
      <div class="flex flex-col gap-2">
        <div class="flex items-center gap-2 text-white/80">
          <Maximize2 class="w-4 h-4" />
          <span class="text-xs font-medium">Ukuran</span>
        </div>
        <input 
          type="range" 
          min="0.1" 
          max="5" 
          step="0.05" 
          v-model.number="transform.scale"
          @input="onSliderChange"
          class="w-full accent-brand"
        />
      </div>

      <!-- Rotation Slider -->
      <div class="flex flex-col gap-2">
        <div class="flex items-center gap-2 text-white/80">
          <RotateCw class="w-4 h-4" />
          <span class="text-xs font-medium">Putar</span>
        </div>
        <input 
          type="range" 
          min="-180" 
          max="180" 
          step="1" 
          v-model.number="transform.rotationY"
          @input="onSliderChange"
          class="w-full accent-brand"
        />
      </div>

      <!-- Offset Z Slider (Depth/Height) -->
      <div class="flex flex-col gap-2">
        <div class="flex items-center gap-2 text-white/80">
          <MoveVertical class="w-4 h-4" />
          <span class="text-xs font-medium">Tinggi</span>
        </div>
        <input 
          type="range" 
          min="-10" 
          max="10" 
          step="0.1" 
          v-model.number="transform.z"
          @input="onSliderChange"
          class="w-full accent-brand"
        />
      </div>
      
      <div class="text-[9px] text-center text-white/50 leading-tight">
        Geser area layar untuk memindah karakter
      </div>
    </div>
  </div>
</template>

<style scoped>
.mirror {
  transform: scaleX(-1);
}
</style>

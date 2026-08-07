<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { Maximize2, RotateCw, ArrowUpDown } from 'lucide-vue-next'

const props = defineProps({
  modelUrl: { type: String, required: true },
  modelScale: { type: Number, default: 1.0 },
  modelOffsetY: { type: Number, default: 0 },
  containerWidth: { type: Number, default: 1080 },
  containerHeight: { type: Number, default: 1440 },
  facingMode: { type: String, default: 'user' }
})

const emit = defineEmits(['loaded'])

const canvasRef = ref(null)
let scene, camera, renderer, model
let animationFrameId = null
let mixer = null
const clock = new THREE.Clock()

// Face tracking state
const faceData = ref(null)

// Interaction State
const transform = ref({
  x: 0,
  y: 0,
  z: 0,
  scale: 1,
  rotationY: 0
})
const touchState = ref({
  isDragging: false,
  startX: 0,
  startY: 0
})

// Active slider tab ('scale' | 'rotate' | 'height' | null)
const activeSlider = ref(null)

function toggleSlider(type) {
  activeSlider.value = activeSlider.value === type ? null : type
}

function onSliderChange() {
  updateModelTransform()
}

function initThree() {
  if (!canvasRef.value) return

  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(45, props.containerWidth / props.containerHeight, 0.1, 1000)
  camera.position.z = 10

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true
  })
  renderer.setSize(props.containerWidth, props.containerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
  scene.add(ambientLight)

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(0, 10, 10)
  scene.add(directionalLight)

  loadModel()
  animate()
}

function loadModel() {
  if (!props.modelUrl) return

  const loader = new GLTFLoader()
  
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
      
      // Normalize model size to a fixed physical size
      const size = box.getSize(new THREE.Vector3())
      const maxDim = Math.max(size.x, size.y, size.z)
      const targetSize = 3
      const scaleToFit = targetSize / (maxDim || 1)
      model.scale.set(scaleToFit, scaleToFit, scaleToFit)
      
      model.position.sub(center.multiplyScalar(scaleToFit))

      // Add container group for easy transform
      const container = new THREE.Group()
      container.add(model)
      model = container
      
      // Setup animation if available
      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(model)
        gltf.animations.forEach((clip) => {
          mixer.clipAction(clip).play()
        })
      } else {
        mixer = null
      }
      
      scene.add(model)
      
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

  const baseScale = props.modelScale * 2
  const finalScale = baseScale * transform.value.scale

  const aspect = props.containerWidth / props.containerHeight
  const vFov = (camera.fov * Math.PI) / 180
  const visibleHeight = 2 * Math.tan(vFov / 2) * camera.position.z
  const visibleWidth = visibleHeight * aspect
  const mirrorMultiplier = props.facingMode === 'user' ? -1 : 1

  // If face tracking data exists, use it as base position
  if (faceData.value) {
    // faceData.x and y are normalized (0 to 1) based on raw video feed.
    const nx = faceData.value.x - 0.5
    const ny = faceData.value.y - 0.5

    // faceData.width is relative to video width (e.g. 0.2 means 20% of width)
    const trackedScale = (faceData.value.width / props.containerWidth) * visibleWidth * 3 * finalScale
    model.scale.set(trackedScale, trackedScale, trackedScale)

    const trackedX = nx * visibleWidth
    const trackedY = -ny * visibleHeight

    // Apply manual offsets from sliders on top of tracked position
    const offsetX = (transform.value.x / clientW) * visibleWidth * mirrorMultiplier
    const offsetY = -(transform.value.y / clientH) * visibleHeight

    model.position.x = (trackedX * mirrorMultiplier) + offsetX
    model.position.y = trackedY + props.modelOffsetY + offsetY
    model.position.z = transform.value.z
    
    // Face rotation
    model.rotation.y = (faceData.value.angle * mirrorMultiplier) + (transform.value.rotationY * Math.PI / 180) * mirrorMultiplier
    model.rotation.z = faceData.value.angle * 0.5 // slight tilt
  } else {
    // Manual placement only
    model.scale.set(finalScale, finalScale, finalScale)

    const clientW = canvasRef.value ? canvasRef.value.clientWidth : props.containerWidth
    const clientH = canvasRef.value ? canvasRef.value.clientHeight : props.containerHeight

    const normalizedX = (transform.value.x / clientW) * visibleWidth
    const normalizedY = -(transform.value.y / clientH) * visibleHeight

    model.position.x = normalizedX * mirrorMultiplier
    model.position.y = normalizedY + props.modelOffsetY
    model.position.z = transform.value.z
    model.rotation.y = (transform.value.rotationY * Math.PI / 180) * mirrorMultiplier
    model.rotation.z = 0
  }
}

function animate() {
  animationFrameId = requestAnimationFrame(animate)
  
  const delta = clock.getDelta()
  if (mixer) {
    mixer.update(delta)
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera)
  }
}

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

// --- Touch drag on canvas ---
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
    transform.value.x = e.touches[0].clientX - touchState.value.startX
    transform.value.y = e.touches[0].clientY - touchState.value.startY
    updateModelTransform()
  }
}

function onTouchEnd() {
  touchState.value.isDragging = false
}

function updateFaceTracking(data) {
  faceData.value = data
  updateModelTransform()
}

// Expose canvas for capturing and face tracking method
defineExpose({
  getCanvas: () => canvasRef.value,
  updateFaceTracking
})

const mounted = ref(false)

onMounted(() => {
  mounted.value = true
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
  <div class="ar-model-container absolute inset-0 z-20 pointer-events-none">
    <!-- WebGL Canvas -->
    <canvas 
      ref="canvasRef" 
      class="w-full h-full block pointer-events-auto touch-none"
      :class="facingMode === 'user' ? 'mirror' : ''"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      @touchend="onTouchEnd"
      @touchcancel="onTouchEnd"
    />

    <Teleport to="#camera-overlay" v-if="mounted">
      <!-- Compact Horizontal Toolbar (bottom of viewport) -->
      <div class="pointer-events-auto px-2 pb-2 w-full max-w-[500px] mx-auto">
        <!-- Active slider area -->
        <div 
          v-if="activeSlider"
          class="mb-2 bg-black/70 backdrop-blur-md rounded-xl px-4 py-2.5 border border-white/15 animate-fade-in mx-2"
        >
          <!-- Scale -->
          <div v-if="activeSlider === 'scale'" class="flex items-center gap-3">
            <Maximize2 class="w-4 h-4 text-white/70 shrink-0" />
            <input 
              type="range" 
              min="0.1" max="5" step="0.05" 
              v-model.number="transform.scale"
              @input="onSliderChange"
              class="flex-1 accent-brand h-1"
            />
            <span class="text-[10px] text-white/60 w-8 text-right">{{ Math.round(transform.scale * 100) }}%</span>
          </div>

          <!-- Rotate -->
          <div v-if="activeSlider === 'rotate'" class="flex items-center gap-3">
            <RotateCw class="w-4 h-4 text-white/70 shrink-0" />
            <input 
              type="range" 
              min="-180" max="180" step="1" 
              v-model.number="transform.rotationY"
              @input="onSliderChange"
              class="flex-1 accent-brand h-1"
            />
            <span class="text-[10px] text-white/60 w-8 text-right">{{ transform.rotationY }}°</span>
          </div>

          <!-- Height -->
          <div v-if="activeSlider === 'height'" class="flex items-center gap-3">
            <ArrowUpDown class="w-4 h-4 text-white/70 shrink-0" />
            <input 
              type="range" 
              min="-10" max="10" step="0.1" 
              v-model.number="transform.z"
              @input="onSliderChange"
              class="flex-1 accent-brand h-1"
            />
            <span class="text-[10px] text-white/60 w-8 text-right">{{ transform.z.toFixed(1) }}</span>
          </div>
        </div>

        <!-- Toggle buttons row -->
        <div class="flex items-center justify-center gap-2">
          <button 
            @click="toggleSlider('scale')"
            class="px-3 py-1.5 rounded-full text-[10px] font-medium transition-all flex items-center gap-1.5"
            :class="activeSlider === 'scale' ? 'bg-brand text-white' : 'bg-black/60 text-white/70 border border-white/15'"
          >
            <Maximize2 class="w-3 h-3" /> Ukuran
          </button>
          <button 
            @click="toggleSlider('rotate')"
            class="px-3 py-1.5 rounded-full text-[10px] font-medium transition-all flex items-center gap-1.5"
            :class="activeSlider === 'rotate' ? 'bg-brand text-white' : 'bg-black/60 text-white/70 border border-white/15'"
          >
            <RotateCw class="w-3 h-3" /> Putar
          </button>
          <button 
            @click="toggleSlider('height')"
            class="px-3 py-1.5 rounded-full text-[10px] font-medium transition-all flex items-center gap-1.5"
            :class="activeSlider === 'height' ? 'bg-brand text-white' : 'bg-black/60 text-white/70 border border-white/15'"
          >
            <ArrowUpDown class="w-3 h-3" /> Tinggi
          </button>
        </div>

        <!-- Hint text -->
        <p class="text-[9px] text-white/40 text-center mt-1.5 drop-shadow-md">Geser layar untuk memindahkan model</p>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.mirror {
  transform: scaleX(-1);
}

.animate-fade-in {
  animation: fadeIn 0.15s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>

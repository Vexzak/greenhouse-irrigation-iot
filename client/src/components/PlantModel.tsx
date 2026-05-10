import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

interface Props {
  onAnimationDone?: () => void;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function PlantModel({ onAnimationDone }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const onDoneRef = useRef(onAnimationDone);

  useEffect(() => {
    onDoneRef.current = onAnimationDone;
  }, [onAnimationDone]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(
      55,
      mount.clientWidth / mount.clientHeight,
      0.1,
      1000
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    mount.appendChild(renderer.domElement);

    // ── Neutral lighting ──
    scene.add(new THREE.AmbientLight(0xffffff, 0.65));

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 5.5);
    keyLight.position.set(6, 8, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.7);
    rimLight.position.set(-5, 6, -5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xffe8c0, 0.3);
    fillLight.position.set(2, -3, 4);
    scene.add(fillLight);

    const topLight = new THREE.DirectionalLight(0xffffff, 1.2);
    topLight.position.set(-1, 15, 2);
    scene.add(topLight);

    let mixer: THREE.AnimationMixer | null = null;
    let animId: number | null = null;
    let isMounted = true;
    let animationDone = false;

    const clock = new THREE.Clock();

    const ZOOM_DURATION = 4.0;
    const SPIN_ROTATIONS = 2.0;
    const IDLE_SPIN_SPEED = 0.18;

    let zoomElapsed = 0;
    let zoomDone = false;
    let growthDone = false;
    let idleAzimuth = 0;

    let orbitTarget = new THREE.Vector3(0, 0, 0);
    let nearDist = 0;
    let farDist = 0;
    let elevationAngle = 0;

    // Drag orbit state
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragAzimuth = 0;
    let dragElevation = 0;

    // Inertia
    let velocityAzimuth = 0;
    let velocityElevation = 0;
    const INERTIA_DAMPING = 0.88;
    const DRAG_SENSITIVITY = 0.007;
    const ELEVATION_MIN = 0.05;
    const ELEVATION_MAX = Math.PI / 2.2;

    // Fail-safe: allow Intro progress even if GLB load/animations break.
    const introFailSafeMs = 3000;
    let failSafeTimeout = window.setTimeout(() => {
      if (!isMounted) return;
      if (!growthDone) {
        growthDone = true;
        zoomDone = true;
        onDoneRef.current?.();
      }
    }, introFailSafeMs);

    const onPointerDown = (e: PointerEvent) => {
      if (!zoomDone) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragAzimuth = idleAzimuth;
      dragElevation = elevationAngle;
      velocityAzimuth = 0;
      velocityElevation = 0;
      mount.setPointerCapture(e.pointerId);
      mount.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || !zoomDone) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;

      const newAzimuth = dragAzimuth - dx * DRAG_SENSITIVITY;
      const newElevation = Math.max(
        ELEVATION_MIN,
        Math.min(ELEVATION_MAX, dragElevation + dy * DRAG_SENSITIVITY)
      );

      velocityAzimuth = newAzimuth - idleAzimuth;
      velocityElevation = newElevation - elevationAngle;

      idleAzimuth = newAzimuth;
      elevationAngle = newElevation;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      mount.releasePointerCapture(e.pointerId);
      mount.style.cursor = "grab";
    };

    mount.style.cursor = "grab";
    mount.addEventListener("pointerdown", onPointerDown);
    mount.addEventListener("pointermove", onPointerMove);
    mount.addEventListener("pointerup", onPointerUp);
    mount.addEventListener("pointercancel", onPointerUp);

    const animate = () => {
      if (!isMounted) return;
      if (animationDone) return;

      animId = requestAnimationFrame(animate);

      const delta = clock.getDelta();
      if (mixer) mixer.update(delta);

      if (!zoomDone) {
        zoomElapsed += delta;
        const t = Math.min(zoomElapsed / ZOOM_DURATION, 1);
        const eased = easeInOutCubic(t);

        const dist = farDist + (nearDist - farDist) * eased;
        const azimuth = SPIN_ROTATIONS * 2 * Math.PI * (1 - eased);
        idleAzimuth = azimuth;

        camera.position.set(
          orbitTarget.x + dist * Math.sin(azimuth) * Math.cos(elevationAngle),
          orbitTarget.y + dist * Math.sin(elevationAngle),
          orbitTarget.z + dist * Math.cos(azimuth) * Math.cos(elevationAngle)
        );
        camera.lookAt(orbitTarget);

        if (t >= 1) {
          zoomDone = true;
          if (!mixer && !growthDone) {
            growthDone = true;
            onDoneRef.current?.();
          }
        }
      } else {
        // Only apply auto-spin / inertia when not actively dragging
        if (!isDragging) {
          if (
            Math.abs(velocityAzimuth) > 0.0001 ||
            Math.abs(velocityElevation) > 0.0001
          ) {
            idleAzimuth += velocityAzimuth;
            elevationAngle = Math.max(
              ELEVATION_MIN,
              Math.min(ELEVATION_MAX, elevationAngle + velocityElevation)
            );
            velocityAzimuth *= INERTIA_DAMPING;
            velocityElevation *= INERTIA_DAMPING;
          } else {
            idleAzimuth -= IDLE_SPIN_SPEED * delta;
          }
        }

        // ✅ Always update camera — runs during drag AND idle/inertia
        camera.position.set(
          orbitTarget.x + nearDist * Math.sin(idleAzimuth) * Math.cos(elevationAngle),
          orbitTarget.y + nearDist * Math.sin(elevationAngle),
          orbitTarget.z + nearDist * Math.cos(idleAzimuth) * Math.cos(elevationAngle)
        );
        camera.lookAt(orbitTarget);
      }

      renderer.render(scene, camera);
    };

    const onResize = () => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const loader = new GLTFLoader();

    loader.load(
      "/elephant_ear.glb",
      (gltf) => {
        if (!isMounted) return;

        if (failSafeTimeout) {
          window.clearTimeout(failSafeTimeout);
          failSafeTimeout = undefined as unknown as number;
        }

        const model = gltf.scene;

        model.traverse((child) => {
          const maybeMesh = child as THREE.Mesh;
          if (!maybeMesh || !maybeMesh.isMesh) return;

          const mesh = maybeMesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((mat) => {
            if (mat instanceof THREE.MeshStandardMaterial) {
              const isLeaf =
                mat.color.g > mat.color.r * 1.2 && mat.color.g > mat.color.b * 1.1;

              if (isLeaf) {
                mat.roughness = Math.max(mat.roughness - 0.45, 0.05);
                mat.metalness = 0.15;
                mat.color.multiplyScalar(0.94);
              } else {
                mat.roughness = Math.min(mat.roughness + 0.3, 1.0);
                mat.metalness = 0;
                mat.color.multiplyScalar(0.96);
              }

              mat.envMapIntensity = 0;
              mat.needsUpdate = true;
            }
          });
        });

        scene.add(model);

        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);

        model.position.sub(center);
        model.position.y += maxDim * 0.1;

        orbitTarget.set(0, maxDim * 0.12, 0);

        const fovRad = camera.fov * (Math.PI / 180);
        nearDist = (maxDim / 2 / Math.tan(fovRad / 2)) * 0.85;
        farDist = nearDist * 6.5;
        elevationAngle = Math.PI / 8;

        const startAzimuth = SPIN_ROTATIONS * 2 * Math.PI;
        camera.position.set(
          orbitTarget.x + farDist * Math.sin(startAzimuth) * Math.cos(elevationAngle),
          orbitTarget.y + farDist * Math.sin(elevationAngle),
          orbitTarget.z + farDist * Math.cos(startAzimuth) * Math.cos(elevationAngle)
        );
        camera.lookAt(orbitTarget);

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(model);

          const growthClip =
            gltf.animations.find((a) => a.name.toLowerCase().includes("growth")) ??
            gltf.animations[0];

          const action = mixer.clipAction(growthClip);
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
          action.timeScale = 1.3;
          action.play();

          mixer.addEventListener("finished", () => {
            if (!growthDone) {
              growthDone = true;
              onDoneRef.current?.();
            }
          });
        } else {
          // No animations: mark done after zoom.
          setTimeout(() => {
            if (!growthDone) {
              growthDone = true;
              onDoneRef.current?.();
            }
          }, ZOOM_DURATION * 1000 + 200);
        }

        animate();
      },
      undefined,
      (err) => {
        console.error("GLB load failed:", err);
        if (!isMounted) return;
        if (!growthDone) {
          growthDone = true;
          zoomDone = true;
          onDoneRef.current?.();
        }
        animate();
      }
    );

    return () => {
      isMounted = false;
      if (failSafeTimeout) window.clearTimeout(failSafeTimeout);

      if (animId != null) cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);

      mount.removeEventListener("pointerdown", onPointerDown);
      mount.removeEventListener("pointermove", onPointerMove);
      mount.removeEventListener("pointerup", onPointerUp);
      mount.removeEventListener("pointercancel", onPointerUp);

      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }

      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        zIndex: 2,
      }}
    />
  );
}
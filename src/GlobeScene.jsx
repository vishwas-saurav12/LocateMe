import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sphere, OrbitControls } from "@react-three/drei";
import { useRef, useMemo, useEffect, useState } from "react";
import * as THREE from "three";

// Constants
const EARTH_RADIUS = 2.0;
const MARKER_RADIUS = 2.05;
const ROTATION_SPEED = 0.0015;
const REVOLUTION_SPEED = 0.0003; // Earth's revolution around Sun (slower than rotation)
const ORBIT_RADIUS = 8; // Distance from Sun
const SUN_RADIUS = 1.5;
const PIN_HEIGHT = 0.15;
const PIN_HEAD_SIZE = 0.04;

// Load texture once outside component to avoid reloading on every render
// Using high-quality NASA Earth texture with realistic colors
const earthTexture = new THREE.TextureLoader().load(
  "https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
);

function CameraController({ targetKey, target, zoom = 4, onAnimating }) {
  const { camera } = useThree();
  const controlsRef = useRef();

  useEffect(() => {
    if (!targetKey || !target) return;

    // Smoothly move camera to look at the target position
    const targetVector = new THREE.Vector3(...target);
    
    // Calculate camera position to face the marker
    const direction = targetVector.clone().normalize();
    const cameraPosition = direction.multiplyScalar(zoom);
    
    // Animate camera movement
    const startPos = camera.position.clone();
    const startTime = Date.now();
    const duration = 1500; // 1.5 seconds

    onAnimating(true); // Notify parent that animation started

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function for smooth animation
      const eased = 1 - Math.pow(1 - progress, 3);
      
      camera.position.lerpVectors(startPos, cameraPosition, eased);
      camera.lookAt(0, 0, 0);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        onAnimating(false); // Notify parent that animation ended
      }
    };
    
    animate();
  }, [targetKey, target, zoom, camera, onAnimating]);

  return <OrbitControls ref={controlsRef} enablePan={false} minDistance={3} maxDistance={15} rotateSpeed={0.5} />;
}

// Pin marker component
function PinMarker({ position }) {
  const pinGroup = useRef();

  // Calculate rotation to face outward from globe center
  const rotation = useMemo(() => {
    const [x, y, z] = position;
    const direction = new THREE.Vector3(x, y, z).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(up, direction);
    return quaternion;
  }, [position]);

  return (
    <group ref={pinGroup} position={position} quaternion={rotation}>
      {/* Pin stick */}
      <mesh position={[0, PIN_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[0.008, 0.008, PIN_HEIGHT, 8]} />
        <meshStandardMaterial color="#ff0000" metalness={0.3} roughness={0.4} />
      </mesh>
      
      {/* Pin head (sphere) */}
      <mesh position={[0, PIN_HEIGHT, 0]}>
        <sphereGeometry args={[PIN_HEAD_SIZE, 16, 16]} />
        <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={0.5} />
      </mesh>

      {/* Pin base (small circle on surface) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.02, 16]} />
        <meshBasicMaterial color="#ff0000" transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

// Sun component
function Sun() {
  return (
    <>
      {/* Sun sphere */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[SUN_RADIUS, 32, 32]} />
        <meshBasicMaterial color="#FDB813" emissive="#FDB813" emissiveIntensity={1} />
      </mesh>
      
      {/* Sun glow effect */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[SUN_RADIUS * 1.3, 32, 32]} />
        <meshBasicMaterial color="#FDB813" transparent opacity={0.3} />
      </mesh>

      {/* Orbit path (ring) */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[ORBIT_RADIUS - 0.02, ORBIT_RADIUS + 0.02, 128]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.1} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

// Earth system with orbit
function EarthSystem({ lat, lng, isAnimating }) {
  const systemRef = useRef();
  const earthRef = useRef();

  // Earth's revolution around the Sun and rotation on axis
  useFrame(() => {
    if (!isAnimating) {
      // Revolution around Sun
      if (systemRef.current) {
        systemRef.current.rotation.y += REVOLUTION_SPEED;
      }
      // Rotation on its own axis
      if (earthRef.current) {
        earthRef.current.rotation.y += ROTATION_SPEED;
      }
    }
  });

  // Convert lat/lng to 3D coordinates on sphere
  const markerPosition = useMemo(() => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);

    const x = -(MARKER_RADIUS * Math.sin(phi) * Math.cos(theta));
    const y = MARKER_RADIUS * Math.cos(phi);
    const z = MARKER_RADIUS * Math.sin(phi) * Math.sin(theta);

    return [x, y, z];
  }, [lat, lng]);

  return (
    <group ref={systemRef}>
      {/* Position Earth at orbit distance from Sun */}
      <group position={[ORBIT_RADIUS, 0, 0]}>
        <Sphere ref={earthRef} args={[EARTH_RADIUS, 64, 64]}>
          <meshStandardMaterial
            map={earthTexture}
            roughness={0.8}
            metalness={0.1}
          />
        </Sphere>

        {/* Pin marker at location */}
        <PinMarker position={markerPosition} />
      </group>
    </group>
  );
}

export default function GlobeScene({ lat, lng }) {
  const [isAnimating, setIsAnimating] = useState(false);

  // Calculate marker position for camera targeting (Earth is at orbit distance)
  const markerPosition = useMemo(() => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);

    // Add orbit offset to marker position
    const x = ORBIT_RADIUS - (MARKER_RADIUS * Math.sin(phi) * Math.cos(theta));
    const y = MARKER_RADIUS * Math.cos(phi);
    const z = MARKER_RADIUS * Math.sin(phi) * Math.sin(theta);

    return [x, y, z];
  }, [lat, lng]);

  // Create a key that changes when coordinates change to trigger animation
  const targetKey = `${lat}-${lng}`;

  return (
    <Canvas
      camera={{ position: [0, 5, 15], fov: 50 }}
      gl={{ physicallyCorrectLights: true }}
    >
      {/* Brighter ambient light to reduce dark areas */}
      <ambientLight intensity={0.4} />

      {/* Main directional light from Sun position */}
      <pointLight position={[0, 0, 0]} intensity={2} color="#ffffff" />

      {/* Fill light from opposite side to reduce shadows */}
      <directionalLight
        position={[-3, 1, -3]}
        intensity={0.5}
        color="#ffffff"
      />

      {/* Top light for better visibility */}
      <directionalLight
        position={[0, 5, 0]}
        intensity={0.3}
        color="#ffffff"
      />

      {/* Camera controller with auto-zoom */}
      <CameraController targetKey={targetKey} target={markerPosition} zoom={12} onAnimating={setIsAnimating} />

      {/* Sun at center */}
      <Sun />

      {/* Earth system with orbit */}
      <EarthSystem lat={lat} lng={lng} isAnimating={isAnimating} />
    </Canvas>
  );
}

import { OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';

// ======================================================
// TURBOFAN MODEL
// ======================================================

function RealisticEngine() {
  const { scene } = useGLTF('/jet_engine.glb');

  const modelData = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();

    box.getSize(size);
    box.getCenter(center);

    const maxDimension = Math.max(size.x, size.y, size.z);

    // Smaller fixed model
    const fitScale = maxDimension > 0 ? 10.51 / maxDimension : 1;

    return {
      center,
      fitScale,
    };
  }, [scene]);

  return (
    <group rotation={[0, Math.PI / 2, 0]}>
      <group
        scale={modelData.fitScale}
        position={[-modelData.center.x, -modelData.center.y, -modelData.center.z]}
      >
        <primitive object={scene} />
      </group>
    </group>
  );
}

// ======================================================
// PRELOAD MODEL
// ======================================================

useGLTF.preload('/jet_engine.glb');

// ======================================================
// MAIN 3D COMPONENT
// ======================================================

export default function Engine3D() {
  return (
    <div
      className="engine-canvas"
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
      }}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{
          position: [8, 3.5, 15],
          fov: 40,
          near: 0.1,
          far: 100,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
        }}
      >
        {/* Lighting */}
        <ambientLight intensity={1.3} />

        <directionalLight position={[8, 10, 8]} intensity={2} />

        <directionalLight position={[-8, 5, -8]} intensity={0.8} />

        <directionalLight position={[0, -5, 5]} intensity={0.5} />

        {/* ONLY THE ENGINE */}
        <RealisticEngine />

        {/* ROTATION ONLY */}
        <OrbitControls
          makeDefault
          enableRotate={true}
          enableZoom={true}
          enablePan={false}
          enableDamping={true}
          dampingFactor={0.06}
          enableKeys={false}
          minPolarAngle={Math.PI * 0.2}
          maxPolarAngle={Math.PI * 0.8}
          target={[0, 0, 0]}
        />
      </Canvas>
    </div>
  );
}

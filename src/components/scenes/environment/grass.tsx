// Grass.tsx
// Based on https://codepen.io/al-ro/pen/jJJygQ by al-ro, rewritten in react-three-fiber and typed for TypeScript

import * as THREE from "three";
import React, { useEffect, useMemo, useRef } from "react";
import {createNoise2D} from "simplex-noise";
import { useFrame, useLoader } from "@react-three/fiber";

// These have been taken from "Realistic real-time grass rendering" by Eddie Lee, 2010
import bladeDiffuse from "/public/assets/images/blade_diffuse.jpg";
import bladeAlpha from "/public/assets/images/blade_alpha.jpg";

// Your custom material registers side effects & element name
// If GrassMaterial is exported, import and extend; otherwise keep side-effect import.
import { GrassMaterial } from "./GrassMaterial";
// If your GrassMaterial file only side-effect registers the material and does NOT export the class,
// comment the line above and uncomment the side-effect import below:
// import "./GrassMaterial";

import { extend } from "@react-three/fiber";

// If you have the class, extend so <grassMaterial /> is recognized by R3F
extend({ GrassMaterial });


import { Object3DNode } from "@react-three/fiber";

// Augment JSX so TS recognizes <grassMaterial .../> element props.
// If your GrassMaterial has a specific class/type, use that instead of `any`.
declare global {
  namespace JSX {
    interface IntrinsicElements {
      grassMaterial: Object3DNode<THREE.ShaderMaterial, typeof THREE.ShaderMaterial> & {
        map?: THREE.Texture;
        alphaMap?: THREE.Texture;
        toneMapped?: boolean;
      };
    }
  }
}

const simplex = createNoise2D(Math.random);
console.log(simplex);


// ---- Props & helpers ----

export type GrassOptions = {
  bW: number;   // blade width
  bH: number;   // blade height
  joints: number;
};

export type GrassProps = JSX.IntrinsicElements["group"] & {
  options?: GrassOptions;
  width?: number;
  instances?: number;
};

type AttributeData = {
  offsets: number[];
  orientations: number[];
  stretches: number[];
  halfRootAngleCos: number[];
  halfRootAngleSin: number[];
};

// ---- Component ----

export default function Grass({
  options = { bW: 0.12, bH: 1, joints: 5 },
  width = 100,
  instances = 50_000,
  ...props
}: GrassProps) {
  const { bW, bH, joints } = options;

  // If you imported GrassMaterial class above:
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  // If you're using side-effect registration only, use: const materialRef = useRef<any>(null);

  const [texture, alphaMap] = useLoader(THREE.TextureLoader, [bladeDiffuse, bladeAlpha]);

  const attributeData = useMemo<AttributeData>(
    () => getAttributeData(instances, width),
    [instances, width]
  );

 const baseGeom = useMemo(
  () => new THREE.PlaneGeometry(bW, bH, 1, 2).translate(0, bH / 2, 0), // joints -> 2
  [bW, bH]
);
// and pass instances = 15000..20000


const groundGeo = useMemo(() => makeGround(width, 32), [width]);

useEffect(() => {
  if (!materialRef.current) return;
  const m = materialRef.current;
  m.alphaTest = 0.5;
  m.transparent = false;
  m.depthWrite = true;
  m.side = THREE.FrontSide; // if acceptable visually
}, []);


  useFrame((state) => {
    if (materialRef.current && (materialRef.current as any).uniforms?.time) {
      (materialRef.current as any).uniforms.time.value = state.clock.elapsedTime / 4;
    }
  });

  // Note: Instanced buffer attributes are attached with "attach" + args.
  // We cast some props to any because R3F's intrinsic attribute prop typing can be conservative.
  return (
    <group {...props}>
      <mesh>
        <instancedBufferGeometry
          index={baseGeom.index}
          attributes-position={baseGeom.attributes.position}
          attributes-uv={baseGeom.attributes.uv}
        >
          <instancedBufferAttribute
            attach="attributes-offset"
            args={[new Float32Array(attributeData.offsets), 3]}
          />
          <instancedBufferAttribute
            attach="attributes-orientation"
            args={[new Float32Array(attributeData.orientations), 4]}
          />
          <instancedBufferAttribute
            attach="attributes-stretch"
            args={[new Float32Array(attributeData.stretches), 1]}
          />
          <instancedBufferAttribute
            attach="attributes-halfRootAngleSin"
            args={[new Float32Array(attributeData.halfRootAngleSin), 1]}
          />
          <instancedBufferAttribute
            attach="attributes-halfRootAngleCos"
            args={[new Float32Array(attributeData.halfRootAngleCos), 1]}
          />
        </instancedBufferGeometry>wwwwww

        {/* If you imported GrassMaterial and extended, this tag works */}
        <grassMaterial ref={materialRef as any} map={texture} alphaMap={alphaMap} toneMapped={false} />

        {/* If you're using side-effect registration only, keep <grassMaterial /> as above */}
      </mesh>

      <mesh position={[0, 0, 0]} geometry={groundGeo}>
        <meshStandardMaterial color="#000f00" />
      </mesh>
    </group>
  );
}

// ---- Helpers ----

function getAttributeData(instances: number, width: number): AttributeData {
  const offsets: number[] = [];
  const orientations: number[] = [];
  const stretches: number[] = [];
  const halfRootAngleSin: number[] = [];
  const halfRootAngleCos: number[] = [];

  let quaternion_0 = new THREE.Vector4();
  let quaternion_1 = new THREE.Vector4();

  // The min and max angle for the growth direction (in radians)
  const min = -0.25;
  const max = 0.25;

  // For each instance of the grass blade
  for (let i = 0; i < instances; i++) {
    // Offset of the roots
    const offsetX = Math.random() * width - width / 2;
    const offsetZ = Math.random() * width - width / 2;
    const offsetY = getYPosition(offsetX, offsetZ);
    offsets.push(offsetX, offsetY, offsetZ);

    // Define random growth directions
    // Rotate around Y
    let angle = Math.PI - Math.random() * (2 * Math.PI);
    halfRootAngleSin.push(Math.sin(0.5 * angle));
    halfRootAngleCos.push(Math.cos(0.5 * angle));

    let RotationAxis = new THREE.Vector3(0, 1, 0);
    let x = RotationAxis.x * Math.sin(angle / 2.0);
    let y = RotationAxis.y * Math.sin(angle / 2.0);
    let z = RotationAxis.z * Math.sin(angle / 2.0);
    let w = Math.cos(angle / 2.0);
    quaternion_0.set(x, y, z, w).normalize();

    // Rotate around X
    angle = Math.random() * (max - min) + min;
    RotationAxis = new THREE.Vector3(1, 0, 0);
    x = RotationAxis.x * Math.sin(angle / 2.0);
    y = RotationAxis.y * Math.sin(angle / 2.0);
    z = RotationAxis.z * Math.sin(angle / 2.0);
    w = Math.cos(angle / 2.0);
    quaternion_1.set(x, y, z, w).normalize();

    // Combine rotations to a single quaternion
    quaternion_0 = multiplyQuaternions(quaternion_0, quaternion_1);

    // Rotate around Z
    angle = Math.random() * (max - min) + min;
    RotationAxis = new THREE.Vector3(0, 0, 1);
    x = RotationAxis.x * Math.sin(angle / 2.0);
    y = RotationAxis.y * Math.sin(angle / 2.0);
    z = RotationAxis.z * Math.sin(angle / 2.0);
    w = Math.cos(angle / 2.0);
    quaternion_1.set(x, y, z, w).normalize();

    // Combine rotations to a single quaternion
    quaternion_0 = multiplyQuaternions(quaternion_0, quaternion_1);

    orientations.push(quaternion_0.x, quaternion_0.y, quaternion_0.z, quaternion_0.w);

    // Define variety in height
    if (i < instances / 3) {
      stretches.push(Math.random() * 1.8);
    } else {
      stretches.push(Math.random());
    }
  }

  return {
    offsets,
    orientations,
    stretches,
    halfRootAngleCos,
    halfRootAngleSin,
  };
}

function multiplyQuaternions(q1: THREE.Vector4, q2: THREE.Vector4): THREE.Vector4 {
  const x = q1.x * q2.w + q1.y * q2.z - q1.z * q2.y + q1.w * q2.x;
  const y = -q1.x * q2.z + q1.y * q2.w + q1.z * q2.x + q1.w * q2.y;
  const z = q1.x * q2.y - q1.y * q2.x + q1.z * q2.w + q1.w * q2.z;
  const w = -q1.x * q2.x - q1.y * q2.y - q1.z * q2.z + q1.w * q2.w;
  return new THREE.Vector4(x, y, z, w);
}

function getYPosition(x: number, z: number): number {
  let y = 2 * simplex(x / 50, z / 50);
  y += 4 * simplex(x / 100, z / 100);
  y += 0.2 * simplex(x / 10, z / 10);
  return y;
}

// Make a ground plane in XZ, then displace Y using your noise fn
function makeGround(width: number, segs = 32): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, width, segs, segs);
  // PlaneGeometry lies in XY facing +Z; rotate so it lies in XZ
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getYPosition(x, z); // your existing noise fn
    pos.setY(i, y);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

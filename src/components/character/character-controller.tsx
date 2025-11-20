import { RigidBody, RapierRigidBody } from "@react-three/rapier";
import { KeyboardControls, useKeyboardControls } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, useMemo } from "react";
import { Vector3 } from "three";
import * as THREE from "three";

const Controls = {
  forward: "forward",
  back: "backward",
  left: "leftward",
  right: "rightward",
  jump: "jump",
  run: "run",
};

const Ball = ({ position }: { position: Vector3 }) => {
  const body = useRef<RapierRigidBody>(null);
  const [, getKeys] = useKeyboardControls();

  useFrame((state, delta) => {
    if (!body.current) return;

    const { forward, backward, leftward, rightward, jump } = getKeys();

    const impulseStrength = 20 * delta;
    const torqueStrength = 10 * delta;

    const impulse = { x: 0, y: 0, z: 0 };
    const torque = { x: 0, y: 0, z: 0 };

    if (forward) {
      impulse.z -= impulseStrength;
      torque.x -= torqueStrength;
    }
    if (backward) {
      impulse.z += impulseStrength;
      torque.x += torqueStrength;
    }
    if (leftward) {
      impulse.x -= impulseStrength;
      torque.z += torqueStrength;
    }
    if (rightward) {
      impulse.x += impulseStrength;
      torque.z -= torqueStrength;
    }

    body.current.applyImpulse(impulse, true);
    body.current.applyTorqueImpulse(torque, true);

    if (jump) {
      if (Math.abs(body.current.linvel().y) < 0.1) {
        body.current.applyImpulse({ x: 0, y: 5, z: 0 }, true);
      }
    }

    // Camera follow
    const bodyPosition = body.current.translation();
    const cameraPosition = new THREE.Vector3();
    cameraPosition.copy(bodyPosition);
    cameraPosition.y += 5;
    cameraPosition.z += 10;

    const cameraTarget = new THREE.Vector3();
    cameraTarget.copy(bodyPosition);

    state.camera.position.lerp(cameraPosition, 0.1);
    state.camera.lookAt(cameraTarget);
  });

  return (
    <RigidBody
      ref={body}
      colliders="ball"
      position={position}
      restitution={0.7}
      friction={1}
      linearDamping={0.5}
      angularDamping={0.5}
    >
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[0.5, 32, 32]} />
        <meshStandardMaterial color="hotpink" />
      </mesh>
    </RigidBody>
  );
};

export const CharacterController = ({ position }: { position: Vector3 }) => {
  const map = useMemo(
    () => [
      { name: Controls.forward, keys: ["ArrowUp", "KeyW"] },
      { name: Controls.back, keys: ["ArrowDown", "KeyS"] },
      { name: Controls.left, keys: ["ArrowLeft", "KeyA"] },
      { name: Controls.right, keys: ["ArrowRight", "KeyD"] },
      { name: Controls.jump, keys: ["Space"] },
      { name: Controls.run, keys: ["Shift"] },
    ],
    []
  );

  return (
    <KeyboardControls map={map}>
      <Ball position={position} />
    </KeyboardControls>
  );
};

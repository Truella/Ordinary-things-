import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, MathUtils } from "three";
import { coats, skin, type Look, type Pose } from "../../convex/appearance";
type XYZ = [number, number, number];
function Oval({ at, size, color }: { at: XYZ; size: XYZ; color: string }) {
  return (
    <mesh position={at} scale={size}>
      <sphereGeometry args={[1, 18, 14]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
function Limb({
  top,
  bottom,
  height,
  color,
}: {
  top: number;
  bottom: number;
  height: number;
  color: string;
}) {
  return (
    <mesh position-y={-height / 2}>
      <cylinderGeometry args={[top, bottom, height, 16]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
const sides = [-1, 1];
export function Avatar({
  look,
  pose,
  preview = false,
  moving = false,
  wave = false,
}: {
  look: Look;
  pose: Pose;
  preview?: boolean;
  moving?: boolean;
  wave?: boolean;
}) {
  const root = useRef<Group>(null),
    body = useRef<Group>(null);
  const [origin] = useState<XYZ>(() => [pose.x, 0, pose.z]);
  const gait = useRef(0);
  const prev = useRef({ x: pose.x, z: pose.z });
  const tone = skin[look.skin],
    color = coats[look.coat],
    hair = ["#39231e", "#7c3627", "#211916", "#593b28"][look.hair];
  useFrame(({ clock }, dt) => {
    const node = root.current,
      torso = body.current;
    if (!node || !torso) return;
    const t = Math.min(dt, 0.1);
    const gap = Math.hypot(pose.x - node.position.x, pose.z - node.position.z);
    const blend = moving || gap > 2 ? 1 : 1 - Math.exp(-10 * t);
    node.position.x += (pose.x - node.position.x) * blend;
    node.position.z += (pose.z - node.position.z) * blend;
    const travelled = Math.hypot(
      node.position.x - prev.current.x,
      node.position.z - prev.current.z,
    );
    prev.current = { x: node.position.x, z: node.position.z };
    const delta = pose.yaw - node.rotation.y;
    node.rotation.y +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-16 * t));
    if (preview)
      node.rotation.y = -0.25 + Math.sin(clock.elapsedTime * 0.7) * 0.24;
    gait.current += Math.min(travelled, 0.25) * 5.1;
    const amount = Math.min(1, travelled / Math.max(dt, 0.001) / 2.5);
    const swing = Math.sin(gait.current) * amount;
    torso.position.y =
      0.66 +
      0.032 * amount * Math.abs(Math.sin(gait.current)) +
      0.006 * Math.sin(clock.elapsedTime * 2.7);
    for (const child of torso.children) {
      if (child.name === "leg" || child.name === "arm") {
        if (child.name === "arm" && child.position.x > 0) {
          child.rotation.z = MathUtils.damp(
            child.rotation.z,
            wave ? 2.52 + Math.sin(clock.elapsedTime * 10) * 0.26 : 0.15,
            12,
            t,
          );
        }
        const phase =
          Math.sign(child.position.x) * (child.name === "arm" ? -0.46 : 0.54);
        child.rotation.x = MathUtils.damp(
          child.rotation.x,
          phase * swing,
          20,
          t,
        );
        if (child.name === "leg")
          child.children[1].rotation.x = Math.max(0, phase * swing) * 0.75;
      }
    }
  });
  return (
    <group ref={root} position={origin}>
      <group ref={body} position-y={0.66}>
        {sides.map((side) => (
          <group name="leg" key={side} position={[side * 0.112, 0, 0]}>
            <Limb top={0.107} bottom={0.091} height={0.285} color="#303444" />
            <group position-y={-0.28}>
              <Limb top={0.093} bottom={0.081} height={0.28} color="#303444" />
              <Oval
                at={[0, -0.297, 0.037]}
                size={[0.103, 0.077, 0.155]}
                color="#432923"
              />
              <Oval
                at={[0, -0.344, 0.04]}
                size={[0.104, 0.034, 0.16]}
                color="#e1c399"
              />
            </group>
          </group>
        ))}
        <LimbBody color={color} />
        {sides.map((side) => (
          <group
            name="arm"
            key={side}
            position={[side * 0.234, 0.414, 0]}
            rotation-z={side * 0.15}
          >
            <Oval at={[0, 0, 0]} size={[0.094, 0.098, 0.102]} color={color} />
            <Limb top={0.096} bottom={0.079} height={0.408} color={color} />
            <Oval
              at={[0, -0.464, 0.02]}
              size={[0.075, 0.098, 0.079]}
              color={tone}
            />
          </group>
        ))}
        <Oval at={[0, 0.545, 0]} size={[0.125, 0.154, 0.121]} color={tone} />
        <group position-y={0.858}>
          <Oval at={[0, 0, 0]} size={[0.339, 0.36, 0.325]} color={tone} />
          <Oval
            at={[0, -0.1, 0.314]}
            size={[0.038, 0.035, 0.03]}
            color={tone}
          />
          {sides.map((side) => (
            <group key={side}>
              <Oval
                at={[side * 0.33, -0.052, 0]}
                size={[0.055, 0.083, 0.045]}
                color={tone}
              />
              <Oval
                at={[side * 0.13, -0.04, 0.301]}
                size={[0.027, 0.047, 0.019]}
                color="#21161b"
              />
              <Oval
                at={[side * 0.122, -0.025, 0.32]}
                size={[0.008, 0.01, 0.006]}
                color="white"
              />
              <Oval
                at={[side * 0.128, 0.045, 0.3]}
                size={[0.055, 0.012, 0.015]}
                color={hair}
              />
              {look.extra === 1 && (
                <mesh position={[side * 0.128, -0.045, 0.332]}>
                  <torusGeometry args={[0.099, 0.012, 8, 24]} />
                  <meshStandardMaterial color="#352522" />
                </mesh>
              )}
            </group>
          ))}
          {look.extra === 1 && (
            <Oval
              at={[0, -0.045, 0.33]}
              size={[0.035, 0.009, 0.01]}
              color="#352522"
            />
          )}
          <mesh position={[0, -0.135, 0.287]} rotation-z={Math.PI * 1.23}>
            <torusGeometry args={[0.06, 0.008, 6, 12, 1.7]} />
            <meshStandardMaterial color="#76382e" />
          </mesh>
          <Oval
            at={[0, 0.144, -0.069]}
            size={[0.368, 0.282, 0.365]}
            color={hair}
          />
          <Oval
            at={[0, 0.012, -0.156]}
            size={[0.351, look.hair === 1 ? 0.41 : 0.298, 0.24]}
            color={hair}
          />
          {look.hair === 0 &&
            Array.from({ length: 12 }, (_, i) => (
              <Oval
                key={i}
                at={[
                  0.282 * Math.sin(i * 0.524),
                  0.208 + 0.033 * Math.sin(i * 6.9),
                  0.275 * Math.cos(i * 0.524),
                ]}
                size={[0.13, 0.15, 0.129]}
                color={hair}
              />
            ))}
          {look.hair === 1 &&
            sides.map((side) => (
              <Oval
                key={side}
                at={[0.302 * side, -0.06, -0.04]}
                size={[0.088, 0.32, 0.224]}
                color={hair}
              />
            ))}
          {look.hair === 2 && (
            <Oval
              at={[0, 0.38, -0.16]}
              size={[0.19, 0.19, 0.19]}
              color={hair}
            />
          )}
          {look.extra === 2 && (
            <group rotation-z={0.18}>
              <Oval
                at={[0.036, 0.338, 0]}
                size={[0.427, 0.17, 0.395]}
                color="#942e22"
              />
              <Oval
                at={[0.03, 0.497, 0]}
                size={[0.036, 0.05, 0.036]}
                color="#942e22"
              />
            </group>
          )}
        </group>
      </group>
    </group>
  );
}
function LimbBody({ color }: { color: string }) {
  return (
    <group position-y={0.477}>
      <Limb top={0.232} bottom={0.258} height={0.52} color={color} />
      <Oval at={[0, -0.005, 0]} size={[0.26, 0.066, 0.23]} color={color} />
      <Oval at={[0, 0.041, 0]} size={[0.194, 0.052, 0.197]} color="#f2d29a" />
      {[0.1, 0.225, 0.35].map((y) => (
        <Oval
          key={y}
          at={[0, -y, 0.247]}
          size={[0.019, 0.019, 0.013]}
          color="#ffc670"
        />
      ))}
      <group position={[0, -0.213, -0.218]}>
        <Oval at={[0, 0, 0]} size={[0.199, 0.226, 0.105]} color="#794027" />
        <Oval
          at={[0, -0.061, -0.059]}
          size={[0.162, 0.104, 0.076]}
          color="#ab5a32"
        />
        <Oval
          at={[0, 0.038, -0.105]}
          size={[0.026, 0.028, 0.01]}
          color="#efba71"
        />
      </group>
    </group>
  );
}

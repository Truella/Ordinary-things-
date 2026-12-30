import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, InstancedMesh, Matrix4 } from "three";
import type { Look, Pose } from "../../convex/appearance";
import type { Space } from "../../convex/rooms";
import { Hall, Shade, Sign } from "./Hall";
import { Avatar } from "./Avatar";
import { type Stop } from "./navigation";
import { obstacles } from "./path";
export type Peer = { _id: string; look: Look; pose: Pose; heartAt?: number };
import type { Controls } from "./controls";
function Trail({ ctrl }: { ctrl: Controls }) {
  const ref = useRef<InstancedMesh>(null);
  const matrix = useMemo(() => new Matrix4(), []);
  useFrame(() => {
    const dots = ref.current;
    if (!dots) return;
    let count = 0;
    let from = ctrl.pose as { x: number; z: number };
    for (const point of ctrl.path) {
      const dx = point.x - from.x,
        dz = point.z - from.z;
      const distance = Math.hypot(dx, dz);
      for (let d = 0.15; d < distance && count < 80; d += 0.36) {
        dots.setMatrixAt(
          count++,
          matrix.makeTranslation(
            from.x + (dx * d) / distance,
            0.05,
            from.z + (dz * d) / distance,
          ),
        );
      }
      from = point;
    }
    dots.count = count;
    dots.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, 80]}
      frustumCulled={false}
      raycast={() => {}}
    >
      <cylinderGeometry args={[0.063, 0.063, 0.018, 8]} />
      <meshBasicMaterial color="#ffdf7e" />
    </instancedMesh>
  );
}
export function Scene({
  guide,
  reveal,
  room,
  look,
  stops,
  ctrl,
  paused,
  near,
  visit,
  peers,
  heart,
}: {
  room: Space;
  guide: () => void;
  reveal: string;
  look: Look;
  stops: Stop[];
  ctrl: Controls;
  paused: boolean;
  near: (stop?: Stop) => void;
  visit: (stop: Stop) => void;
  peers: Peer[];
  heart: boolean;
}) {
  const featured = stops.find((s) => s.kind === "art" && s.item._id === reveal);
  const blocks = useMemo(() => obstacles(stops), [stops]);

  const display = useRef<import("three").Group>(null);
  const pos = ctrl.pose;
  const cameraPos = useMemo(() => new Vector3(), []);
  const initialized = useRef(false);
  const invalidate = useThree((state) => state.invalidate);
  // Wake on input. Once camera and limbs settle, a quiet hall needs no render loop.
  const settle = useRef(0);
  useEffect(() => {
    if (paused) return;
    function wake() {
      settle.current = performance.now() + 700;
      invalidate();
    }
    wake();
    window.addEventListener("keydown", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("pointerup", wake);
    const timer = window.setTimeout(wake, 2700);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("pointerup", wake);
    };
  }, [invalidate, paused, peers, stops, heart]);
  useEffect(() => {
    if (paused) ctrl.stop();
  }, [ctrl, paused]);
  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.08);
    if (!paused) {
      ctrl.advance(dt, stops, blocks, near, visit);
      if (ctrl.moving || ctrl.path.length || ctrl.keys.size)
        settle.current = performance.now() + 550;
      if (performance.now() < settle.current) invalidate();
    }
    // Hide foreground displays when the camera follows a visitor behind them.
    for (const child of display.current?.children ?? []) {
      if (child.name === "art" || child.name === "desk")
        child.visible = !(
          child.position.z > pos.z + 0.9 &&
          Math.abs(child.position.x - pos.x) <
            (child.name === "desk" ? 2 : 1.15)
        );
    }
    const portrait = size.width < size.height;
    // Pull back near the entrance so both sides of a room fit on a phone.
    const wide =
      portrait && !(featured && paused)
        ? Math.min(1, Math.max(0, (pos.z + 0.5) / 3.7)) *
          Math.max(0, 1 - Math.abs(pos.x) / 3)
        : 0;
    if ("fov" in camera) {
      const fov = 53 + wide * 16;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    const follow = portrait ? 1 : 0.78;
    cameraPos.set(
      pos.x * follow,
      (portrait ? 4.35 + wide * 1.3 : 4.1) +
        (ctrl.previous?.kind === "art" ? 0.9 : 0),
      pos.z + (portrait ? 6 + wide * 3.5 : 5.15),
    );
    if (featured && paused) cameraPos.set(featured.x, 3.25, featured.z + 4.8);
    camera.position.lerp(
      cameraPos,
      initialized.current &&
        !(featured && matchMedia("(prefers-reduced-motion: reduce)").matches)
        ? 1 - Math.exp(-9 * dt)
        : 1,
    );
    if (featured && paused && camera.position.distanceTo(cameraPos) > 0.01)
      invalidate();
    initialized.current = true;
    camera.lookAt(
      camera.position.x,
      featured && paused ? 1.15 : 1.65 + 0.5 * wide,
      camera.position.z -
        (featured && paused ? 4.8 : portrait ? 7.15 + wide * 2.65 : 6.55),
    );
  });
  return (
    <>
      {featured && (
        <pointLight
          position={[featured.x, 3.35, featured.z + 1.3]}
          color="#ffe2ae"
          intensity={7}
          distance={4.5}
        />
      )}
      <group ref={display}>
        <Hall
          guide={guide}
          room={room}
          stops={stops}
          tap={(to) => ctrl.tap(to, blocks)}
          target={(s) => ctrl.walkTo(s, stops)}
        />
      </group>
      {!paused && <Trail ctrl={ctrl} />}
      <group visible={!(featured && paused)}>
        <Avatar look={look} pose={pos} moving wave={heart} />
        <PlayerMark pose={pos} heart={heart} />
      </group>
      {peers.map((peer) => (
        <Neighbor key={peer._id} local={pos} other={peer.pose}>
          <Avatar look={peer.look} pose={peer.pose} />
          <Sign
            text={peer.look.name || "Visitor"}
            at={[peer.pose.x, 2.24, peer.pose.z]}
            width={1.48}
            height={0.28}
          />
          <PlayerMark
            pose={peer.pose}
            heart={false}
            heartAt={peer.heartAt}
            remote
          />
        </Neighbor>
      ))}
    </>
  );
}
function PlayerMark({
  pose,
  heart,
  heartAt,
  remote = false,
}: {
  pose: Pose;
  heart: boolean;
  heartAt?: number;
  remote?: boolean;
}) {
  const reaction = useRef<import("three").Group>(null);
  const marker = useRef<import("three").Group>(null);
  useFrame(() => {
    if (reaction.current)
      reaction.current.visible =
        heart || (!!heartAt && Date.now() - heartAt < 2600);
    marker.current?.position.set(pose.x, 0, pose.z);
  });
  return (
    <group ref={marker}>
      <Shade at={[0, 0.024, 0]} size={[1.25, 0.88]} />
      {!remote && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.03}>
          <ringGeometry args={[0.43, 0.456, 36]} />
          <meshBasicMaterial color="#ffdb80" />
        </mesh>
      )}
      <group ref={reaction}>
        <Sign text="♥" at={[0, 2.68, 0]} width={1.05} height={0.48} />
      </group>
    </group>
  );
}

// Keep both silhouettes visible if two people stand on the same spot.
function Neighbor({
  local,
  other,
  children,
}: {
  local: Pose;
  other: Pose;
  children: React.ReactNode;
}) {
  const ref = useRef<import("three").Group>(null);
  useFrame((_, delta) => {
    const node = ref.current;
    if (!node) return;
    const dx = other.x - local.x;
    const gap = Math.hypot(dx, other.z - local.z);
    const offset = (dx >= 0 ? 1 : -1) * Math.max(0, 1.08 - gap);
    node.position.x += (offset - node.position.x) * (1 - Math.exp(-14 * delta));
  });
  return <group ref={ref}>{children}</group>;
}

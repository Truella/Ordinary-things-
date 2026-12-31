import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Mesh, InstancedMesh, Matrix4, type Group } from "three";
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
  cancelJourney,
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
  cancelJourney: () => void;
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
  const invalidate = useThree((state) => state.invalidate);
  const visitor = useRef<Group>(null);
  const opacity = useRef(1);
  const reduced = useMemo(
    () => matchMedia("(prefers-reduced-motion: reduce)"),
    [],
  );
  useEffect(() => ctrl.view.subscribe(invalidate), [ctrl, invalidate]);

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
    const view = ctrl.view.step(
      pos,
      size.width < size.height,
      dt,
      reduced.matches,
    );
    if (view.moving) invalidate();
    if ("fov" in camera && camera.fov !== view.fov) {
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(view.x, view.y, view.z);
    camera.rotation.set(-view.pitch, -view.yaw, 0, "YXZ");
    if (featured && paused && !view.overhead && !view.first) {
      camera.position.set(featured.x, 3.25, featured.z + 4.8);
      camera.lookAt(featured.x, 1.15, featured.z);
    }
    // Test the sight line in camera coordinates, independent of room orientation.
    const sin = Math.sin(view.yaw),
      cos = Math.cos(view.yaw);
    let covers = false;
    for (const child of display.current?.children ?? []) {
      if (child.name === "roof") child.visible = !view.overhead;
      if (child.name !== "art" && child.name !== "desk") continue;
      const x = child.position.x - pos.x,
        z = child.position.z - pos.z;
      const depth = x * sin - z * cos;
      const side = Math.abs(x * cos + z * sin);
      child.visible =
        view.first ||
        view.overhead ||
        !(
          depth < -0.25 &&
          -depth < view.radius + 1 &&
          side < (child.name === "desk" ? 1.9 : 1.05)
        );
      if (child.name === "art" && depth > 0 && depth < 2.15 && side < 0.67)
        covers = true;
    }
    const model = visitor.current;
    if (model) {
      model.visible =
        !view.first &&
        (view.overhead || view.radius > 0.6) &&
        !(featured && paused);
      const fade = covers && !view.overhead ? 0.18 : 1;
      if (Math.abs(fade - opacity.current) > 0.001) {
        opacity.current =
          reduced.matches || Math.abs(fade - opacity.current) < 0.015
            ? fade
            : opacity.current +
              (fade - opacity.current) * (1 - Math.exp(-16 * dt));
        model.traverse((node) => {
          if (node instanceof Mesh) {
            const transparent = opacity.current < 1;
            if (node.material.transparent !== transparent) {
              node.material.transparent = transparent;
              node.material.needsUpdate = true;
            }
            node.material.opacity = opacity.current;
          }
        });
        invalidate();
      }
    }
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
          tap={(to) =>
            ctrl.view.floorTap(() => {
              cancelJourney();
              ctrl.tap(to, blocks);
              // The render loop can be idle by the time a single tap is confirmed.
              invalidate();
            })
          }
          target={(s) => {
            cancelJourney();
            ctrl.walkTo(s, stops);
            invalidate();
          }}
        />
      </group>
      {!paused && <Trail ctrl={ctrl} />}
      <group ref={visitor}>
        <Avatar look={look} pose={pos} moving wave={heart} />
      </group>
      <PlayerMark pose={pos} heart={heart} />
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

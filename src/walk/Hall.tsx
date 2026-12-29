import { useEffect, useMemo, useState } from "react";
import {
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from "three";
import { rooms, type Space } from "../../convex/rooms";
import type { Exhibit } from "../collection";
import type { Stop, Point } from "./navigation";

type XYZ = [number, number, number];
function Box({ at, size, color }: { at: XYZ; size: XYZ; color: string }) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
function paint(
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}
function useMap(make: () => CanvasTexture) {
  const [map] = useState(make);
  useEffect(() => () => map.dispose(), [map]);
  return map;
}
export function Sign({
  text,
  at,
  width,
  height = 0.37,
}: {
  text: string;
  at: XYZ;
  width: number;
  height?: number;
}) {
  const map = useMemo(
    () =>
      paint(768, 128, (c) => {
        c.fillStyle = "#22221c";
        c.fillRect(0, 0, 768, 128);
        c.strokeStyle = c.fillStyle = "#ffe3aa";
        c.lineWidth = 4;
        c.strokeRect(7, 7, 754, 114);
        c.font = "bold 69px Georgia";
        c.textAlign = "center";
        c.fillText(text, 384, 87, 711);
      }),
    [text],
  );
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={at}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={map} />
    </mesh>
  );
}
export function Shade({
  at,
  size,
  light = false,
}: {
  at: XYZ;
  size: [number, number];
  light?: boolean;
}) {
  const map = useMap(() =>
    paint(128, 128, (c) => {
      const fill = c.createRadialGradient(64, 64, 0, 64, 64, 63);
      fill.addColorStop(0, light ? "#ffe09b8c" : "#1a0b05ac");
      fill.addColorStop(1, light ? "#ffe09b00" : "#1a0b0500");
      c.fillStyle = fill;
      c.fillRect(0, 0, 128, 128);
    }),
  );
  return (
    <mesh position={at} rotation-x={-Math.PI / 2}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} transparent depthWrite={false} />
    </mesh>
  );
}
const brass = "#c4964d",
  stone = "#ead8b4",
  wood = "#633b26";
function Floor({ onTap }: { onTap: (p: Point) => void }) {
  const map = useMap(() => {
    const t = paint(512, 512, (c) => {
      c.fillStyle = "#693e26";
      c.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 8; y++)
        for (let x = -1; x < 4; x++) {
          const l = x * 128 + (y % 2) * 64;
          c.fillStyle = ["#ac7451", "#9b6743", "#bb865d", "#a06c47", "#ae7550"][
            (y * 7 + x + 1) % 5
          ];
          c.fillRect(l, y * 64, 127, 63);
          c.fillStyle = "#56311122";
          for (let j = 0; j < 19; j++)
            c.fillRect(l + ((j * 17) % 67), y * 64 + ((j * 13) % 61), 50, 1);
        }
    });
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(2.6, 2.2);
    t.anisotropy = 4;
    return t;
  });
  return (
    <mesh
      rotation-x={-Math.PI / 2}
      onClick={(e) => {
        e.stopPropagation();
        onTap({ x: e.point.x, z: e.point.z });
      }}
    >
      <planeGeometry args={[14, 12]} />
      <meshStandardMaterial map={map} />
    </mesh>
  );
}
function Picture({ item }: { item: Exhibit }) {
  const [map, setMap] = useState<Texture>();
  useEffect(() => {
    if (!item.imageUrl) return;
    let live = true;
    const texture = new TextureLoader().load(
      item.imageUrl,
      (t) => {
        t.colorSpace = SRGBColorSpace;
        if (live) setMap(t);
      },
      undefined,
      () => {
        if (live) setMap(undefined);
      },
    );
    return () => {
      live = false;
      texture.dispose();
    };
  }, [item.imageUrl]);
  const ratio = map
    ? (map.image as HTMLImageElement).width /
      (map.image as HTMLImageElement).height
    : 1;
  const w = Math.min(1.48, 1.48 * ratio),
    h = w / ratio;
  return (
    <>
      {!item.isDemo && (
        <>
          <Box
            at={[0, 1.48 + h / 2, -0.065]}
            size={[w + 0.16, h + 0.16, 0.09]}
            color={brass}
          />
          <Box
            at={[0, 1.48 + h / 2, -0.015]}
            size={[w + 0.1, h + 0.1, 0.015]}
            color={stone}
          />
        </>
      )}
      {map && (
        <mesh position={[0, 1.48 + h / 2, 0.01]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={map} transparent alphaTest={0.1} />
        </mesh>
      )}
      <Shade at={[0, 1.447, 0]} size={[1.5, 0.7]} />
    </>
  );
}
function Portal({ room }: { room: Space }) {
  return (
    <>
      <Box at={[0, 1.52, -0.49]} size={[2.38, 3.04, 0.2]} color="#201a15" />
      <mesh position={[0, 3.03, -0.385]}>
        <circleGeometry args={[1.195, 32]} />
        <meshBasicMaterial color="#13110e" />
      </mesh>
      <mesh position={[0, 3.04, -0.33]}>
        <torusGeometry args={[1.25, 0.126, 10, 36, Math.PI]} />
        <meshStandardMaterial color={stone} />
      </mesh>
      <mesh position={[0, 3.04, -0.33]}>
        <torusGeometry args={[1.08, 0.025, 6, 36, Math.PI]} />
        <meshBasicMaterial color="#ffc472" />
      </mesh>
      {[-1, 1].map((d) => (
        <group key={d}>
          <Box
            at={[d * 1.25, 1.52, -0.33]}
            size={[0.26, 3.04, 0.29]}
            color={stone}
          />
          <Box
            at={[d * 1.25, 3, -0.33]}
            size={[0.42, 0.17, 0.43]}
            color={brass}
          />
          <Box
            at={[d * 1.25, 0.19, -0.33]}
            size={[0.42, 0.38, 0.43]}
            color={stone}
          />
          <mesh position={[d * 1.08, 1.52, -0.34]}>
            <boxGeometry args={[0.045, 3.03, 0.04]} />
            <meshBasicMaterial color="#ffc472" />
          </mesh>
        </group>
      ))}
      <Sign text={room} at={[0, 2.77, -0.17]} width={2.12} height={0.49} />
      <Shade at={[0, 0.01, 0]} size={[3, 3]} light />
    </>
  );
}
function Desk() {
  return (
    <>
      <Box at={[0, 0.59, 0]} size={[3.24, 1.18, 1.1]} color={wood} />
      <Box at={[0, 1.21, 0]} size={[3.46, 0.15, 1.3]} color={brass} />
      <Box at={[0, 0.15, 0]} size={[3.33, 0.11, 1.16]} color={brass} />
      <Sign
        text="Add an object"
        at={[0, 0.72, 0.57]}
        width={2.3}
        height={0.44}
      />
      <Box at={[0.6, 1.32, 0.1]} size={[0.83, 0.07, 0.54]} color={stone} />
      <Box at={[-1, 1.58, 0]} size={[0.065, 0.62, 0.065]} color={brass} />
      <mesh position={[-1, 1.93, 0]}>
        <cylinderGeometry args={[0.17, 0.31, 0.4, 16]} />
        <meshBasicMaterial color="#ffe7ac" />
      </mesh>
      <pointLight
        position={[-1, 1.77, 0.25]}
        color="#ffbd61"
        intensity={3}
        distance={3}
      />
    </>
  );
}
function Planter({ x }: { x: number }) {
  return (
    <group position={[x, 0, -5]}>
      <Shade at={[0, 0.01, 0]} size={[2, 1.6]} />
      <mesh position-y={0.46}>
        <cylinderGeometry args={[0.38, 0.25, 0.9, 14]} />
        <meshStandardMaterial color="#99532f" />
      </mesh>
      <mesh position-y={0.89}>
        <cylinderGeometry args={[0.416, 0.416, 0.135, 14]} />
        <meshStandardMaterial color={brass} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => (
        <group key={i} rotation-y={2.4 * i} position-y={0.95}>
          <group rotation-z={0.16 + i * 0.105}>
            <mesh
              position-y={0.58}
              scale={[0.13, 0.68 + (i % 3) * 0.16, 0.074]}
            >
              <sphereGeometry args={[1, 9, 8]} />
              <meshStandardMaterial
                color={["#3a703f", "#849654", "#245334"][i % 3]}
              />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
function Clock() {
  return (
    <group position={[-2.42, 0, -5.14]}>
      <Box at={[0, 1.63, 0]} size={[1.14, 3.26, 0.52]} color="#32190f" />
      <Box at={[0, 1.18, 0.27]} size={[0.72, 1.75, 0.04]} color="#1a1511" />
      {[0.19, 2.14, 3.28].map((y) => (
        <Box key={y} at={[0, y, 0]} size={[1.32, 0.1, 0.64]} color={brass} />
      ))}
      <Box at={[0, 1.48, 0.31]} size={[0.04, 1.28, 0.05]} color={brass} />
      <mesh position={[0, 0.81, 0.32]}>
        <circleGeometry args={[0.24, 24]} />
        <meshStandardMaterial color={brass} />
      </mesh>
      <mesh position={[0, 2.7, 0.3]}>
        <circleGeometry args={[0.49, 40]} />
        <meshBasicMaterial color="#ffe0a5" />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <group key={i} position={[0, 2.7, 0.32]} rotation-z={(i * Math.PI) / 6}>
          <Box at={[0, 0.4, 0]} size={[0.03, 0.09, 0.02]} color={wood} />
        </group>
      ))}
      {[1, -1].map((d) => (
        <group key={d} position={[0, 2.7, 0.35]} rotation-z={d}>
          <Box
            at={[0, d === 1 ? 0.1 : 0.16, 0]}
            size={[0.04, d === 1 ? 0.2 : 0.32, 0.02]}
            color={wood}
          />
        </group>
      ))}
    </group>
  );
}
export function Hall({
  room,
  stops,
  tap,
  target,
}: {
  room: Space;
  stops: Stop[];
  tap: (p: Point) => void;
  target: (s: Stop) => void;
}) {
  const hub = room === "Grand Hall";
  const vintage = room === "Vintage Wing";
  const wall = vintage
    ? "#61351e"
    : hub
      ? "#153e32"
      : ["#854536", "#174344", "#345976", "#61354b"][rooms.indexOf(room)];
  return (
    <>
      <hemisphereLight args={["#fff3e0", "#d0a175", 1.55]} />
      <directionalLight
        position={[-4, 8, 5]}
        intensity={1.65}
        color={vintage ? "#ffca80" : "#fff0db"}
      />
      <Floor onTap={tap} />
      {hub ? (
        <>
          <group rotation-x={-Math.PI / 2} position={[0, 0.019, 0]}>
            <mesh>
              <circleGeometry args={[1.95, 64]} />
              <meshStandardMaterial color="#193d35" />
            </mesh>
            {[1.25, 1.76, 1.89].map((r) => (
              <mesh key={r} position-z={0.003}>
                <ringGeometry args={[r, r + 0.034, 64]} />
                <meshStandardMaterial color={brass} />
              </mesh>
            ))}
            {Array.from({ length: 16 }, (_, i) => (
              <group key={i} rotation-z={(i * Math.PI) / 8}>
                <mesh
                  position={[0, 0.78, 0.006]}
                  scale={[0.15, i % 2 ? 0.45 : 0.83, 1]}
                >
                  <circleGeometry args={[1, 4]} />
                  <meshStandardMaterial color={i % 2 ? brass : stone} />
                </mesh>
              </group>
            ))}
          </group>
        </>
      ) : (
        <>
          {vintage ? <Clock /> : <Planter x={-2.42} />}
          <Planter x={2.42} />
        </>
      )}
      {[-1, 1].map((d) => (
        <group key={d} position={[d * 3.25, 4.54, -2.85]}>
          <Box at={[0, 0.72, 0]} size={[0.04, 1.48, 0.04]} color={brass} />
          <mesh>
            <sphereGeometry args={[0.225, 14, 12]} />
            <meshBasicMaterial color="#ffe9b2" />
          </mesh>
          <mesh position-y={0.18}>
            <cylinderGeometry args={[0.13, 0.32, 0.2, 16]} />
            <meshStandardMaterial color={brass} />
          </mesh>
        </group>
      ))}

      {[-1, 1].map((d) => (
        <group key={d}>
          <Box
            at={[d * 6.08, 0.003, 0]}
            size={[0.05, 0.005, 11.5]}
            color={brass}
          />
          <Box
            at={[d * 6.21, 0.004, 0]}
            size={[0.12, 0.005, 11.5]}
            color={wood}
          />
          <Box
            at={[0, 0.003, d * 4.81]}
            size={[12.2, 0.005, 0.05]}
            color={brass}
          />
          <Box
            at={[0, 0.004, d * 4.94]}
            size={[12.5, 0.005, 0.12]}
            color={wood}
          />
        </group>
      ))}
      <Shade at={[0, 0.01, -4.5]} size={[6, 3]} />
      <Box at={[0, 6.03, 0]} size={[14, 0.15, 12]} color={stone} />
      <Box at={[0, 3, -5.84]} size={[14, 6, 0.3]} color={wall} />
      <Box at={[0, 1, -5.63]} size={[14, 2, 0.13]} color={wood} />
      <Box at={[0, 2, -5.51]} size={[14, 0.075, 0.12]} color={brass} />
      <Sign text={room} width={3.15} height={0.49} at={[0, 4.78, -5.33]} />
      {[-1, 1].map((d) => (
        <group key={d}>
          <Box at={[6.96 * d, 3, 0]} size={[0.12, 6, 12]} color={wall} />
          <Box at={[6.84 * d, 0.43, 0]} size={[0.14, 0.86, 12]} color={wood} />
          <Box at={[6.78 * d, 0.92, 0]} size={[0.14, 0.08, 12]} color={brass} />
          {[-4, 0, 4].map((z) => (
            <group key={z}>
              <Box
                at={[6.82 * d, 3.1, z]}
                size={[0.1, 3.55, 2.58]}
                color={brass}
              />
              <mesh position={[6.74 * d, 3.1, z]}>
                <boxGeometry args={[0.06, 3.4, 2.43]} />
                <meshBasicMaterial color="#ffe9bc" />
              </mesh>
              <Box
                at={[6.66 * d, 3.1, z]}
                size={[0.09, 3.4, 0.084]}
                color={wood}
              />
              <Box
                at={[6.66 * d, 3.4, z]}
                size={[0.09, 0.08, 2.43]}
                color={wood}
              />
              <Shade at={[5.88 * d, 0.014, z]} size={[3, 4]} light />
            </group>
          ))}
          {[d * (hub ? 3.87 : 2.65)].map((x) => (
            <group key={x}>
              <mesh position={[x, 2.63, -5.42]}>
                <cylinderGeometry args={[0.15, 0.21, 5.26, 16]} />
                <meshStandardMaterial color={stone} />
              </mesh>
              <Box
                at={[x, 0.29, -5.42]}
                size={[0.55, 0.58, 0.56]}
                color={stone}
              />
              <Box
                at={[x, 5.22, -5.42]}
                size={[0.6, 0.19, 0.56]}
                color={brass}
              />
            </group>
          ))}
        </group>
      ))}
      <Box at={[0, 5.39, -5.55]} size={[14, 0.26, 0.49]} color={stone} />
      <Box at={[0, 5.18, -5.56]} size={[14, 0.08, 0.38]} color={brass} />
      {stops.map((s, i) => (
        <group
          key={s.kind === "art" ? s.item._id : i}
          name={s.kind}
          position={[s.x, 0, s.z]}
          onClick={(e) => {
            e.stopPropagation();
            target(s);
          }}
        >
          {s.kind === "door" ? (
            <group scale-x={hub ? 0.85 : 1}>
              <Portal room={s.room} />
            </group>
          ) : s.kind === "desk" ? (
            <Desk />
          ) : (
            <>
              <Shade at={[0, 0.01, 0]} size={[5, 5]} light />
              <Shade at={[0.08, 0.02, 0.12]} size={[3.5, 3]} />
              <Box
                at={[0, 0.69, 0]}
                size={[1.32, 1.38, 1.32]}
                color={vintage ? "#512b1e" : stone}
              />
              <Box
                at={[0, 0.09, 0]}
                size={[1.45, 0.18, 1.45]}
                color="#452b20"
              />
              <Box at={[0, 0.2, 0]} size={[1.39, 0.055, 1.39]} color={brass} />
              <Box
                at={[0, 1.38, 0]}
                size={[1.45, 0.13, 1.45]}
                color="#fff0d2"
              />
              <Sign
                text={
                  (vintage ? s.item.vintage + " · " : "") +
                  s.item.title.slice(0, 30)
                }
                width={1.2}
                height={0.31}
                at={[0, 0.91, 0.67]}
              />
              <Picture item={s.item} />
            </>
          )}
        </group>
      ))}
    </>
  );
}

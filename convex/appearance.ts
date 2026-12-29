export const skin = ["#ffe0bd", "#dca16f", "#a86643", "#644031"];
export const coats = ["#b74729", "#287569", "#43528b", "#d7992e"];
export const hair = ["Curls", "Bob", "Bun", "Crop"];
export const extras = ["None", "Glasses", "Beret"];
export type Look = {
  skin: number;
  coat: number;
  hair: number;
  extra: number;
  name: string;
};
export type Pose = { x: number; z: number; yaw: number };

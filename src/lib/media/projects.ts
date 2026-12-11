import { z } from "zod";
const number = (min: number, max: number) => z.number().finite().min(min).max(max);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
export const projectSchema = z.object({
  version: z.literal(1), id: z.string().min(1).max(100), name: z.string().trim().min(1).max(100), savedAt: z.string().max(100),
  source: z.object({ name: z.string().max(500), size: number(0, 1e14), duration: number(0, 1e7) }).nullable(),
  music: z.object({ name: z.string().max(500), size: number(0, 1e14) }).nullable(),
  settings: z.object({
    positions: z.object({ image: z.object({ x: number(-.45, .45), y: number(-.45, .45), scale: number(.25, 2) }), text: z.object({ x: number(-.45, .45), y: number(-.45, .45), scale: number(.25, 2) }), logo: z.object({ x: number(-.45, .45), y: number(-.45, .45), scale: number(.25, 2) }) }).optional(),
    trimS: number(0, 1e7), trimE: number(0, 1e7), aspect: z.enum(["original", "16:9", "9:16", "1:1", "4:5"]),
    short: z.union([z.literal(0), z.literal(480), z.literal(720), z.literal(1080), z.literal(2160)]),
    quality: z.enum(["source", "high", "compact"]), fps: z.union([z.literal(24), z.literal(30), z.literal(60)]),
    fit: z.enum(["cover", "contain"]), panX: number(-1, 1), panY: number(-1, 1), zoom: number(1, 3),
    brightness: number(50, 150), contrast: number(50, 150), saturation: number(0, 200),
    showLogo: z.boolean(), logoCorner: z.enum(["top-right", "top-left", "bottom-right", "bottom-left"]),
    logoSize: number(5, 35), logoOpacity: number(0.1, 1), vol: number(0, 1), musicVol: number(0, 1), musicOffset: number(0, 1e7),
    fadeIn: number(0, 3), fadeOut: number(0, 3),
    overlays: z.array(z.object({ id: z.string().max(100), text: z.string().max(10000), start: number(0, 1e7), end: number(0, 1e7), x: number(0.05, 0.95), y: number(0.05, 0.95), size: number(20, 160), color, box: z.boolean(), anim: z.enum(["none", "fade", "slide", "pop", "typewriter"]) })).max(200),
    ticker: z.object({ enabled: z.boolean(), text: z.string().max(10000), label: z.string().max(500), speed: number(30, 600), size: number(20, 90), position: z.enum(["top", "bottom"]), background: color, color }),
  }),
});
export type EditorProject = z.infer<typeof projectSchema>;
export const PROJECT_KEY = "ktg.editor.projects.v1";
export function parseProject(text: string): EditorProject {
  if (text.length > 1_000_000) throw new Error("Project file is too large. Choose a KTG project backup, not a video.");
  const result = projectSchema.safeParse(JSON.parse(text));
  if (!result.success) throw new Error("This is not a supported KTG project file. Your current editor has not changed.");
  return result.data;
}
export function readProjects(): EditorProject[] {
  const raw = localStorage.getItem(PROJECT_KEY);
  if (!raw) return [];
  return z.array(projectSchema).max(50).parse(JSON.parse(raw));
}
export function writeProjects(projects: EditorProject[]) {
  const validated = z.array(projectSchema).max(50).parse(projects);
  localStorage.setItem(PROJECT_KEY, JSON.stringify(validated));
}
export function sourceMatches(project: EditorProject, file: { name: string; size: number }) {
  return project.source?.name === file.name && project.source.size === file.size;
}

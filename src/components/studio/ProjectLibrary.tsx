import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { downloadBlob, slug } from "@/lib/media/brand";
import { parseProject, readProjects, writeProjects, type EditorProject } from "@/lib/media/projects";
import { Field, Section, inputCls } from "./ui";

export function ProjectLibrary({ capture, restore }: { capture: () => Omit<EditorProject, "id" | "name" | "savedAt" | "version">; restore: (project: EditorProject) => void }) {
  const [projects, setProjects] = useState<EditorProject[]>([]);
  const [id, setId] = useState("");
  const [name, setName] = useState("My video project");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  function fail() { setError(true); setNotice("Browser saving is unavailable or full. Download a project backup instead."); }
  useEffect(() => { try { setProjects(readProjects()); } catch { fail(); } }, []);
  function snapshot(): EditorProject { return parseProject(JSON.stringify({ ...capture(), version: 1, id: id || crypto.randomUUID(), name: name.trim(), savedAt: new Date().toISOString() })); }
  function save() {
    try {
      const project = snapshot();
      const next = [project, ...projects.filter(p => p.id !== project.id)];
      writeProjects(next); setProjects(next); setId(project.id); setError(false); setNotice("Project saved on this browser. Media files are not copied.");
    } catch { fail(); }
  }
  function open(project: EditorProject) { restore(project); setId(project.id); setName(project.name); setError(false); setNotice("Project opened. Re-select the original video and any background music when requested."); }
  return <Section title="Local projects">
    <p className="text-xs text-muted-foreground">Private, manual saving on this browser only. Backups contain editing settings, not media. Keep your originals; clearing browser data removes saved projects.</p>
    <Field label="Project name"><input aria-label="Project name" className={inputCls} maxLength={100} value={name} onChange={e => setName(e.target.value)} /></Field>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" onClick={save} disabled={!name.trim()}>Save project</Button>
      <Button size="sm" variant="outline" onClick={() => { setId(""); setName("My video project"); setNotice("Next save creates a separate project without clearing your timeline."); }}>Save as new</Button>
      <Button size="sm" variant="outline" disabled={!name.trim()} onClick={() => { try { const p = snapshot(); downloadBlob(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }), `${slug(p.name)}.ktgproject.json`); } catch { setError(true); setNotice("Enter a valid project name before backing up."); } }}>Download project backup</Button>
    </div>
    <Field label="Import project backup"><input aria-label="Import project backup" type="file" accept=".json,.ktgproject.json" className={inputCls} onChange={async e => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { if (f.size > 1_000_000) throw new Error("Choose a small KTG project backup, not a video."); open(parseProject(await f.text())); } catch (err) { setError(true); setNotice(err instanceof Error ? err.message : "Could not open this project."); } }} /></Field>
    <details><summary className="cursor-pointer text-sm font-medium">Saved projects ({projects.length})</summary>
      <p className="my-2 text-xs text-muted-foreground">Open a project, change its name and save to rename it. Opening replaces unsaved settings.</p>
      {projects.map(p => <div key={p.id} className="my-2 space-y-2 rounded-lg border border-border p-2"><p className="truncate text-sm font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{p.savedAt.slice(0, 19).replace("T", " ")} UTC</p><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => open(p)}>Open {p.name}</Button><Button size="sm" variant="outline" aria-label={`Delete ${p.name}`} onClick={() => { try { const next = projects.filter(x => x.id !== p.id); writeProjects(next); setProjects(next); if (id === p.id) setId(""); setError(false); setNotice("Saved project deleted. Your open timeline is unchanged."); } catch { fail(); } }}>Delete</Button></div></div>)}
    </details>
    {notice && <p role="status" className={`text-xs ${error ? "text-destructive" : "text-muted-foreground"}`}>{notice}</p>}
  </Section>;
}

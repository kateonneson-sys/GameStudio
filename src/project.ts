export type BlockKind = "grass" | "stone" | "wood" | "blue" | "red";

export interface BlockData {
  id: string;
  kind: BlockKind;
  position: [number, number, number];
  scale: [number, number, number];
}

export interface WorldProject {
  version: 1;
  name: string;
  blocks: BlockData[];
}

export function downloadProject(project: WorldProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "world"}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function readProject(file: File): Promise<WorldProject> {
  const parsed: unknown = JSON.parse(await file.text());
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("version" in parsed) ||
    !("blocks" in parsed) ||
    !Array.isArray(parsed.blocks)
  ) {
    throw new Error("This file is not a valid BlockWorld project.");
  }
  const project = parsed as WorldProject;
  if (project.version !== 1) throw new Error("Unsupported project version.");
  return project;
}
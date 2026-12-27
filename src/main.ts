import { WorldEditor } from "./world";
import { downloadProject, readProject, type BlockKind } from "./project";
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <header class="topbar">
    <div class="brand"><div class="brand-mark">B</div><div><strong>BlockWorld</strong><small>STUDIO</small></div></div>
    <div class="project-name"><span class="status-dot"></span><span id="projectTitle">Untitled World</span></div>
    <div class="top-actions">
      <button class="button button-quiet" id="loadBtn">Open</button>
      <button class="button button-primary" id="saveBtn">Save project</button>
      <input id="fileInput" type="file" accept=".json,application/json" hidden />
    </div>
  </header>
  <main class="layout">
    <aside class="sidebar left-sidebar">
      <div class="panel-heading"><span>CREATE</span><span class="muted">＋</span></div>
      <p class="section-label">BUILDING BLOCKS</p>
      <div class="block-grid">
        <button class="block-choice" data-kind="grass"><i class="swatch grass"></i><span>Grass</span></button>
        <button class="block-choice" data-kind="stone"><i class="swatch stone"></i><span>Stone</span></button>
        <button class="block-choice" data-kind="wood"><i class="swatch wood"></i><span>Wood</span></button>
        <button class="block-choice" data-kind="blue"><i class="swatch blue"></i><span>Blue</span></button>
        <button class="block-choice" data-kind="red"><i class="swatch red"></i><span>Red</span></button>
      </div>
      <div class="sidebar-divider"></div>
      <p class="section-label">TOOLS</p>
      <button class="tool-row" id="deleteBtn"><span class="tool-icon">⌫</span>Delete selected <kbd>Del</kbd></button>
      <div class="sidebar-divider"></div>
      <div class="tip-card"><strong>Quick tip</strong><p>Click a block to select it. Orbit around your world by dragging the mouse.</p></div>
      <div class="sidebar-bottom"><span class="online-dot"></span> Local project <span class="version">v0.1.0</span></div>
    </aside>
    <section class="workspace">
      <div class="viewport-toolbar"><div class="view-label"><span class="view-icon">◇</span> 3D VIEW</div><div class="toolbar-right"><span class="hint">Drag to orbit · Scroll to zoom</span><button class="button button-play" id="playBtn">▶ Play</button></div></div>
      <div class="viewport-wrap"><canvas id="viewport"></canvas><div class="viewport-help">BLOCKWORLD EDITOR <span>·</span> YOUR WORLD, YOUR RULES</div></div>
      <footer class="bottom-bar"><span><i class="online-dot"></i> Ready</span><span id="selectionText">Nothing selected</span><span>Perspective view</span></footer>
    </section>
    <aside class="sidebar right-sidebar">
      <div class="panel-heading"><span>EXPLORER</span><span class="muted">☷</span></div>
      <div class="explorer-root">▾ &nbsp; Workspace</div>
      <div class="explorer-item">▰ &nbsp; Baseplate</div>
      <div class="sidebar-divider"></div>
      <div class="panel-heading properties-heading"><span>PROPERTIES</span></div>
      <div class="empty-properties" id="properties"><div class="empty-icon">◇</div><strong>No object selected</strong><p>Select an object in the 3D view to inspect it.</p></div>
      <div class="sidebar-bottom">BlockWorld Studio <span class="version">Preview</span></div>
    </aside>
  </main>
  <div class="toast" id="toast" role="status"></div>
`;

const canvas = document.querySelector<HTMLCanvasElement>("#viewport")!;
const selectionText = document.querySelector<HTMLSpanElement>("#selectionText")!;
const properties = document.querySelector<HTMLDivElement>("#properties")!;
const toast = document.querySelector<HTMLDivElement>("#toast")!;
const editor = new WorldEditor(canvas, (id) => {
  selectionText.textContent = id ? `Selected: ${id.slice(0, 8)}` : "Nothing selected";
  properties.innerHTML = id
    ? `<div class="property-object"><div class="property-cube">▰</div><div><strong>Block</strong><small>${id.slice(0, 8)}</small></div></div><p class="property-note">Object selected in the 3D workspace.</p>`
    : `<div class="empty-icon">◇</div><strong>No object selected</strong><p>Select an object in the 3D view to inspect it.</p>`;
});
editor.enableMouseLook();

function notify(message: string) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2200);
}

document.querySelectorAll<HTMLButtonElement>(".block-choice").forEach((button) => {
  button.addEventListener("click", () => {
    editor.addBlock(button.dataset.kind as BlockKind);
    notify(`${button.dataset.kind} block added`);
  });
});

document.querySelector<HTMLButtonElement>("#deleteBtn")!.addEventListener("click", () => {
  editor.deleteSelected();
  notify("Selected object deleted");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Delete" || event.key === "Backspace") {
    const target = event.target as HTMLElement;
    if (target.tagName !== "INPUT" && target.tagName !== "TEXTAREA") editor.deleteSelected();
  }
});

document.querySelector<HTMLButtonElement>("#saveBtn")!.addEventListener("click", () => {
  downloadProject(editor.exportProject());
  notify("Project saved as a JSON file");
});

const fileInput = document.querySelector<HTMLInputElement>("#fileInput")!;
document.querySelector<HTMLButtonElement>("#loadBtn")!.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  try {
    const project = await readProject(file);
    editor.importProject(project);
    document.querySelector("#projectTitle")!.textContent = project.name;
    notify("Project loaded");
  } catch (error) {
    notify(error instanceof Error ? error.message : "Could not load project");
  }
  fileInput.value = "";
});

let playing = false;
const playButton = document.querySelector<HTMLButtonElement>("#playBtn")!;
playButton.addEventListener("click", () => {
  playing = !playing;
  editor.setPlayMode(playing);
  playButton.textContent = playing ? "■ Stop" : "▶ Play";
  playButton.classList.toggle("is-playing", playing);
  notify(playing ? "Play mode enabled · WASD to move" : "Back in edit mode");
});
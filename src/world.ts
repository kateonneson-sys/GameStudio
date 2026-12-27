import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { BlockData, BlockKind, WorldProject } from "./project";

const COLORS: Record<BlockKind, number> = {
  grass: 0x55a84f,
  stone: 0x9299a5,
  wood: 0x9a6337,
  blue: 0x3988e8,
  red: 0xe45b5b
};

export class WorldEditor {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  readonly renderer: THREE.WebGLRenderer;
  readonly controls: OrbitControls;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private blocks = new Map<string, THREE.Mesh>();
  private selected: THREE.Mesh | null = null;
  private selectionBox: THREE.BoxHelper | null = null;
  private onSelection: (id: string | null) => void;
  private canvas: HTMLCanvasElement;
  private playMode = false;
  private keys = new Set<string>();
  private yaw = 0;
  private pitch = 0;
  private lastTime = 0;

  constructor(canvas: HTMLCanvasElement, onSelection: (id: string | null) => void) {
    this.canvas = canvas;
    this.onSelection = onSelection;
    this.scene.background = new THREE.Color(0x9bc7e8);
    this.scene.fog = new THREE.Fog(0x9bc7e8, 35, 100);

    this.camera.position.set(10, 10, 14);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 1, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x64748b, 2.1);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(12, 20, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshStandardMaterial({ color: 0x6d9d59, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    ground.name = "Ground";
    this.scene.add(ground);

    const grid = new THREE.GridHelper(100, 100, 0x526477, 0x8195a8);
    grid.position.y = 0.005;
    this.scene.add(grid);

    canvas.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("resize", this.resize);
    canvas.addEventListener("click", this.handlePlayClick);
    this.resize();
    this.animate(0);
  }

  private resize = () => {
    const width = this.canvas.clientWidth || 1;
    const height = this.canvas.clientHeight || 1;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };

  private animate = (time: number) => {
    requestAnimationFrame(this.animate);
    const delta = Math.min((time - this.lastTime) / 1000, 0.05);
    this.lastTime = time;
    if (this.playMode) this.updatePlayer(delta);
    else this.controls.update();
    if (this.selectionBox && this.selected) this.selectionBox.update();
    this.renderer.render(this.scene, this.camera);
  };

  addBlock(kind: BlockKind): string {
    const id = crypto.randomUUID();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ color: COLORS[kind], roughness: 0.82 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(Math.round((Math.random() - 0.5) * 8), 0.5, Math.round((Math.random() - 0.5) * 8));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { id, kind };
    this.scene.add(mesh);
    this.blocks.set(id, mesh);
    this.select(mesh);
    return id;
  }

  private select(mesh: THREE.Mesh | null) {
    if (this.selectionBox) {
      this.scene.remove(this.selectionBox);
      this.selectionBox = null;
    }
    this.selected = mesh;
    if (mesh) {
      this.selectionBox = new THREE.BoxHelper(mesh, 0xffdf70);
      this.scene.add(this.selectionBox);
    }
    this.onSelection(mesh ? String(mesh.userData.id) : null);
  }

  deleteSelected() {
    if (!this.selected) return;
    const id = String(this.selected.userData.id);
    this.scene.remove(this.selected);
    this.blocks.delete(id);
    this.select(null);
  }

  private handlePointerDown = (event: PointerEvent) => {
    if (this.playMode || event.button !== 0) return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects([...this.blocks.values()]);
    this.select(hits.length ? hits[0].object as THREE.Mesh : null);
  };

  exportProject(name = "My World"): WorldProject {
    const blocks: BlockData[] = [...this.blocks.entries()].map(([id, mesh]) => ({
      id,
      kind: mesh.userData.kind as BlockKind,
      position: [mesh.position.x, mesh.position.y, mesh.position.z],
      scale: [mesh.scale.x, mesh.scale.y, mesh.scale.z]
    }));
    return { version: 1, name, blocks };
  }

  importProject(project: WorldProject) {
    for (const mesh of this.blocks.values()) {
      this.scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.blocks.clear();
    this.select(null);
    for (const block of project.blocks) {
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      const material = new THREE.MeshStandardMaterial({
        color: COLORS[block.kind] ?? COLORS.stone,
        roughness: 0.82
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...block.position);
      mesh.scale.set(...block.scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { id: block.id, kind: block.kind };
      this.scene.add(mesh);
      this.blocks.set(block.id, mesh);
    }
  }

  setPlayMode(enabled: boolean) {
    this.playMode = enabled;
    this.controls.enabled = !enabled;
    if (enabled) {
      this.camera.position.set(0, 2.5, 8);
      this.yaw = 0;
      this.pitch = 0;
      this.canvas.requestPointerLock?.();
    } else if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  private handlePlayClick = () => {
    if (!this.playMode || document.pointerLockElement === this.canvas) return;
    this.canvas.requestPointerLock?.();
  };

  private handleKeyDown = (event: KeyboardEvent) => {
    this.keys.add(event.code);
    if (this.playMode && ["KeyW", "KeyA", "KeyS", "KeyD", "Space"].includes(event.code)) {
      event.preventDefault();
    }
  };

  private handleKeyUp = (event: KeyboardEvent) => this.keys.delete(event.code);

  private updatePlayer(delta: number) {
    const speed = 7 * delta;
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    if (this.keys.has("KeyW")) this.camera.position.addScaledVector(forward, speed);
    if (this.keys.has("KeyS")) this.camera.position.addScaledVector(forward, -speed);
    if (this.keys.has("KeyD")) this.camera.position.addScaledVector(right, speed);
    if (this.keys.has("KeyA")) this.camera.position.addScaledVector(right, -speed);
    this.camera.position.y = 2.5;
    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  enableMouseLook() {
    document.addEventListener("mousemove", (event) => {
      if (!this.playMode || document.pointerLockElement !== this.canvas) return;
      this.yaw -= event.movementX * 0.002;
      this.pitch -= event.movementY * 0.002;
      this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch));
    });
  }
}
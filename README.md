# BlockWorld Studio

A browser-based, Roblox-inspired 3D world-building starter. Create simple block worlds, select and remove objects, switch into play mode, and save/load projects as JSON.

> This is an original starter project inspired by the broad idea of accessible user-generated 3D worlds. It is not affiliated with Roblox and does not use Roblox code, branding, or assets.

## Features

- 3D editor viewport with orbit, pan, and zoom controls
- Add grass, stone, wood, and colored blocks
- Click objects to select them
- Delete the selected object
- Play mode with a basic first-person-style movement controller (WASD + mouse look)
- Save and load worlds as JSON files
- Responsive editor layout

## Requirements

- Node.js 20. if possible (Node.js 18+ should also work)
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Build

```bash
npm run build
npm run preview
```

## Controls

### Editor
- Left-click a block to select it
- Drag with the left mouse button on empty space to orbit
- Right-drag to pan
- Mouse wheel to zoom
- Use the toolbar to add blocks or delete the selected block

### Play mode
- Click **Play** to enter play mode
- WASD to move
- Mouse to look around (click the viewport if pointer lock is not active)
- Esc to leave pointer lock, then click **Stop** to return to the editor

## Project structure

```text
src/
  main.ts       App setup and editor UI
  style.css     Application styling
  world.ts      Three.js scene, camera, objects, selection and controls
  project.ts    JSON save/load helpers and project data types
```

## Roadmap ideas

- Terrain and advanced building tools
- Object properties and transform gizmos
- Multiplayer editing and shared worlds
- User accounts, cloud saves, and publishing
- Scripting system with sandboxing
- Asset library and creator marketplace
- Permissions, moderation, and age-appropriate safety tools

## License

MIT. See [LICENSE](./LICENSE).

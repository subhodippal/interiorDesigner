# RoomCraft – 3D Interior Designer

A Coohom-style interior design web app that runs entirely in the browser (static files, no build step, no backend).

- **2D floor-plan editor** – draw walls, polygon / rectangular rooms, add doors & windows, live dimensions, snapping, pan / zoom
- **3D view (Three.js)** – live-synced with the plan; orbit, top and first-person *walk* modes, auto cut-away walls, soft shadows
- **Structure tools** – straight walls, **curved / rounded walls** (drag the round handle to bend), and **balcony fences & grills** (vertical grill, ornate, horizontal rails, glass) that can be curved too
- **Furniture library (400 models, 16 categories)** – living, dining, bedroom, kitchen, bathroom, baby & kid, home office, entertainment, hallway, balcony, home décor, lighting, electronics, prayer room. Indian-home items (mandir, tulsi, jhula, geyser, hand shower, Indian toilet, AC, fans, tube lights, air cooler, washer, oven, air fryer, induction, chimney, RO…), table lamps, lots of decor, plants, aquarium, kids' furniture. Click-to-place or drag into 2D/3D; wall snapping; tabletop items rest on the furniture below them
- **Doors & windows (26 types)** – flush, bathroom, panel, glass-panel, carved main door, double, French, sliding, folding, barn, arched, wooden-plank and PVC doors; sliding, casement, picture, grill, louvre, small, French, arched and round windows
- **Finishes** – 38 floor materials (wood, herringbone, parquet, tiles, hex, checker, mosaic, marble, granite, stone, carpet…), 56 wall paint colours plus a colour picker, 24 wall finishes (brick, stone, wood slats, wainscot, subway & mosaic tiles, wallpaper, plaster…)
- **Units** – switch between mm, cm, m, inches and feet any time (top-right). In any size field you can type units too: `45cm`, `18in`, `5'6"`, `1.2m`
- **Properties panel** – exact width / length / height (in your unit), elevation, rotation (number, slider, 90° buttons), keep-proportions, colour; walls & fences: length, curve, thickness, height, style; door swing; room name
- **Undo / redo**, auto-save to the browser, save/open project `.json`, export floor-plan PNG and 3D render PNG
- **Layout templates** – furnished 2 BHK apartment, studio, blank canvas

## Run locally

ES modules need an HTTP server (opening `index.html` via `file://` won't work):

```bash
npm start            # = node server.js  →  http://localhost:8080
node server.js 3000  # custom port
```

## Host on GitHub Pages

1. Create a GitHub repository and push this folder to it.
2. **Settings → Pages → Build and deployment → Deploy from a branch**, choose `main` and `/ (root)`.
3. Your app will be live at `https://<user>.github.io/<repo>/`.

Three.js is loaded from the jsDelivr CDN through the import map in `index.html` (pinned to `three@0.160.0`). To self-host it instead, download `three.module.js` and the `examples/jsm` folder and change the two import-map URLs.

## Controls

| Action | How |
| --- | --- |
| Tools | `V` select · `W` wall · `C` curved wall · `F` fence/grill · `G` curved fence · `R` room (polygon) · `B` room (rectangle) · `M` ruler (click a wall or two points to measure) |
| Place furniture / door / window | Click a library card then click the plan, or drag it in |
| Move / rotate | Drag item · drag the round handle · `Q` / `E` · arrow keys |
| Edit nodes | Select a wall or room and drag its end-points |
| Delete / duplicate | `Del` · `Ctrl+D` |
| Undo / redo | `Ctrl+Z` / `Ctrl+Y` |
| Move a whole room | Drag the room — its walls and the furniture inside move with it |
| Box select | Drag on empty space (or `Shift`+drag anywhere) to select several things; drag to move them, `Del` to delete, arrows to nudge |
| Pan / zoom plan | Middle / right mouse or `Space`+drag · wheel |
| Walk mode | `W A S D` move · drag to look · `Shift` run · `Esc` exit |

## Project structure

```
index.html        page + import map
css/style.css     UI theme
js/main.js        bootstrap + keyboard shortcuts
js/store.js       project data model, undo/redo, persistence, geometry helpers
js/plan2d.js      2D canvas editor
js/view3d.js      Three.js scene, walls with openings, picking, walk mode
js/catalog.js     core models, door/window models, thumbnails
js/furniture2-6.js extra models (bathroom, kitchen, kids, hallway, balcony, décor, lighting, electronics, prayer…)
js/units.js       mm / cm / m / in / ft display and parsing
js/materials.js   floor textures (generated on canvas) and colours
js/templates.js   starter layouts
js/ui.js          side panel, properties panel, menus
```

### Adding your own furniture

Add an entry to the `FURN` array in `js/catalog.js`:

```js
{ id: 'ottoman', name: 'Ottoman', cat: 'Living room', w: 0.6, d: 0.6, h: 0.4, color: '#b08968',
  build: (g, c) => { rbox(g, 0.6, 0.4, 0.6, 0.08, c, 0, 0, 0); } }
```

Models are centred on x/z with the base at y = 0 and the *front* facing `+z`. To use glTF files instead, load them with `GLTFLoader` inside `build` (or `buildItem`) and scale to `w × h × d`.


## Player, lights & phones
- **Player view** (3D bar → Player): third-person Minecraft-style character with a wide camera. WASD / joystick to move, drag to turn the camera, wheel / pinch to zoom, Space = jump, E = use the nearest door / light / fan (or click it). Walls block you; closed doors must be opened first.
- **Lights & fans:** double-click (or tap in Preview) to switch on / off; fans spin, lights glow. Tick **Night** in the 3D bar to see them light the room.
- **Outside** is grass by default (change it in the 3D bar). Ceiling can be shown in any 3D view.
- **Phones (landscape):** one pane at a time (2D or 3D); Furniture / Properties open as drawers; on-screen joystick, Jump, Run and Use buttons in Walk / Player view.

## Accounts, cloud projects & sharing
Opening the app shows a **home screen**: *Create new project*, *Your projects* and *Shared with me*. Sign in with Google to save projects to the shared OneDB Supabase project (autosaved, in its own `interiordesigner` schema) and share them by e-mail (view or edit). Setup steps: `supabase/SETUP.md`; keys are already in `js/config.js`. Without keys the app still works and saves one draft in the browser.

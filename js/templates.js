import { getDef, getOpeningDef } from './catalog.js';

const D = Math.PI / 180;
const item = (s, type, x, y, deg = 0, o = {}) => s.addItem(getDef(type), x, y, { rot: deg * D, ...o });
const open = (s, type, x, y, o = {}) => {
  const op = s.addOpeningAt(getOpeningDef(type), x, y);
  if (op) Object.assign(op, o);
  return op;
};
const rect = (x0, y0, x1, y1) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];

function apartment(s) {
  s.data.meta.name = '2 BHK Apartment';
  s.addRoomPoly(rect(0, 0, 6.5, 9.4), { name: 'Living room', floor: 'concrete' });
  s.addRoomPoly(rect(6.5, 0, 11, 3.6), { name: 'Bedroom 1', floor: 'wood-oak' });
  s.addRoomPoly(rect(6.5, 5.9, 11, 9.4), { name: 'Bedroom 2', floor: 'wood-oak' });
  s.addRoomPoly(rect(6.5, 3.6, 8.7, 5.9), { name: 'Bathroom 1', floor: 'marble' });
  s.addRoomPoly(rect(8.7, 3.6, 11, 5.9), { name: 'Bathroom 2', floor: 'tile-white' });

  // openings
  open(s, 'door1', 5.2, 9.4); open(s, 'win2', 1.2, 0); open(s, 'slide', 5.2, 0);
  open(s, 'win2', 0, 4.8); open(s, 'win1', 0, 6.6);
  open(s, 'door1', 6.5, 2.6); open(s, 'door1', 6.5, 7.0);
  open(s, 'win2', 10.2, 0); open(s, 'win2', 10.2, 9.4);
  open(s, 'door1', 8.0, 3.6); open(s, 'door1', 9.4, 5.9); open(s, 'winS', 11, 4.2);

  // living + dining + kitchen
  item(s, 'rug', 3.0, 2.9, 0, { w: 2.8, d: 1.9 });
  item(s, 'tvunit', 3.0, 0.33); item(s, 'tv', 3.0, 0.33);
  item(s, 'sofa3', 3.0, 4.4, 180); item(s, 'armchair', 1.1, 2.9, -90); item(s, 'armchair', 4.9, 2.9, 90);
  item(s, 'coffee', 3.0, 2.85); item(s, 'lamp', 0.55, 4.9); item(s, 'plant', 0.5, 0.5); item(s, 'snakeplant', 5.95, 5.2);
  item(s, 'clock', 6.375, 0.6, 90); item(s, 'ac', 6.29, 1.5, 90); item(s, 'tulsi', 5.9, 6.0);
  item(s, 'frameset', 6.375, 6.3, 90, { elev: 1.4 }); item(s, 'tubelight', 0.15, 6.0, -90, { elev: 2.0 });
  item(s, 'bookshelf', 6.225, 4.3, 90); item(s, 'painting', 0.125, 2.9, -90);
  item(s, 'ceilingfan', 3.0, 2.9); item(s, 'pendant', 3.0, 7.3);
  item(s, 'dtable', 3.0, 7.3);
  for (const x of [2.5, 3.5]) { item(s, 'dchair', x, 6.6, 0); item(s, 'dchair', x, 8.0, 180); }
  item(s, 'dchair', 1.9, 7.3, -90); item(s, 'dchair', 4.1, 7.3, 90);
  item(s, 'sideboard', 3.0, 9.075, 180); item(s, 'painting', 3.0, 9.275, 180);
  item(s, 'kbase', 0.4, 5.9, -90); item(s, 'ksink', 0.4, 6.5, -90); item(s, 'kcook', 0.4, 7.1, -90);
  item(s, 'kbase', 0.4, 7.7, -90); item(s, 'kbase', 0.4, 8.3, -90); item(s, 'fridge', 0.45, 8.95, -90);
  item(s, 'wallcab', 0.275, 7.95, -90); item(s, 'wallcab', 0.275, 8.55, -90); item(s, 'chimney', 0.35, 7.1, -90);
  item(s, 'oven', 0.4, 7.7, -90); item(s, 'airfryer', 0.4, 8.3, -90); item(s, 'fishbowl', 3.0, 7.3);

  // bedroom 1
  item(s, 'bed', 8.6, 1.1); item(s, 'nightstand', 7.5, 0.3); item(s, 'nightstand', 9.7, 0.3);
  item(s, 'tablelamp', 7.5, 0.3); item(s, 'tablelamp', 9.7, 0.3); item(s, 'ac', 8.6, 0.21, 0, { elev: 2.1 }); item(s, 'frame', 8.6, 0.115, 0, { elev: 1.5, w: 0.8 });
  item(s, 'wardrobe', 10.6, 2.3, 90); item(s, 'ceilingfan', 8.6, 2.8); item(s, 'plant', 6.9, 0.5);
  // bedroom 2
  item(s, 'bed', 8.8, 8.3, 180, { color: '#c9b79f' }); item(s, 'nightstand', 7.7, 9.1, 180); item(s, 'nightstand', 9.9, 9.1, 180);
  item(s, 'wardrobe', 10.6, 7.0, 90, { color: '#8a6a4a' }); item(s, 'desk', 8.0, 6.35); item(s, 'officechair', 8.0, 7.0, 180);
  item(s, 'ceilingfan', 8.8, 6.9); item(s, 'plant', 6.9, 9.0); item(s, 'dressing', 7.3, 8.7, 0); item(s, 'tubelight', 10.85, 7.0, 90, { elev: 2.0 });
  // bathrooms
  item(s, 'toilet', 6.95, 4.4, -90); item(s, 'vanity', 8.375, 5.2, 90); item(s, 'bathtub', 7.4, 5.425, 180, { w: 1.4 });
  item(s, 'toilet', 9.4, 4.05); item(s, 'vanity', 10.2, 3.925); item(s, 'shower', 10.45, 5.35, 180);
  item(s, 'handshower', 6.66, 4.75, -90); item(s, 'showerhead', 10.7, 5.5, 90); item(s, 'geyser', 8.4, 3.95, 90); item(s, 'bathmirror', 10.2, 3.72, 0);
  item(s, 'switchboard', 6.425, 3.0, -90, { elev: 1.2 });

  // balcony above the living room: sliding door + curved grill fence
  s.addRoomPoly([{ x: 4.0, y: -1.4 }, { x: 6.5, y: -1.4 }, { x: 6.5, y: 0 }, { x: 4.0, y: 0 }], { name: 'Balcony', floor: 'tile-dark', walls: false });
  s.addWall({ x: 4.0, y: 0 }, { x: 4.0, y: -1.4 }, null, { kind: 'fence', style: 'ornate' });
  s.addWall({ x: 4.0, y: -1.4 }, { x: 6.5, y: -1.4 }, null, { kind: 'fence', style: 'grill', bend: -0.5 });
  s.addWall({ x: 6.5, y: -1.4 }, { x: 6.5, y: 0 }, null, { kind: 'fence', style: 'ornate' });
  item(s, 'jhula', 5.25, -0.43, 180); item(s, 'planter', 4.3, -1.25, 90, { w: 0.7 }); item(s, 'clothstand', 6.1, -0.8, 90);
  item(s, 'washer', 4.35, -0.35, 90);
}

function studio(s) {
  s.data.meta.name = 'Studio';
  s.addRoomPoly([{ x: 0, y: 0 }, { x: 5.2, y: 0 }, { x: 5.2, y: 2.2 }, { x: 7, y: 2.2 }, { x: 7, y: 5.5 }, { x: 0, y: 5.5 }], { name: 'Studio', floor: 'wood-dark' });
  s.addRoomPoly(rect(5.2, 0, 7, 2.2), { name: 'Bathroom', floor: 'tile-dark' });
  open(s, 'door1', 6.0, 5.5); open(s, 'win2', 2.2, 0); open(s, 'win2', 0, 2.8); open(s, 'win1', 7, 3.9); open(s, 'door1', 5.2, 1.4);
  item(s, 'rug', 2.7, 3.2, 0, { w: 2.6, d: 1.8, color: '#9a8f82' });
  item(s, 'bed', 1.0, 1.1); item(s, 'nightstand', 2.05, 0.3); item(s, 'wardrobe', 3.7, 0.4, 0, { w: 1.4 });
  item(s, 'sofa2', 2.7, 4.65, 180); item(s, 'coffee', 2.7, 3.4); item(s, 'tvunit', 2.7, 2.55, 0, { w: 1.4 });
  item(s, 'kbase', 6.65, 3.2, 90); item(s, 'ksink', 6.65, 3.8, 90); item(s, 'kcook', 6.65, 4.4, 90); item(s, 'fridge', 6.6, 5.1, 90);
  item(s, 'dtableR', 5.0, 3.9, 0, { w: 1.0, d: 1.0 }); item(s, 'dchair', 5.0, 3.2, 0); item(s, 'dchair', 5.0, 4.6, 180);
  item(s, 'toilet', 5.55, 0.45); item(s, 'vanity', 6.4, 0.325); item(s, 'shower', 6.45, 1.65, 180);
  item(s, 'plant', 0.5, 5.0); item(s, 'pendant', 2.7, 3.0); item(s, 'lamp', 4.2, 4.9);
}

function empty(s) { s.data.meta.name = 'Empty project'; }

export const TEMPLATES = [
  { id: 'apartment', name: '2 BHK Apartment', desc: '11 × 9.4 m · living, 2 bedrooms, 2 baths', build: apartment },
  { id: 'studio', name: 'Studio', desc: '7 × 5.5 m · open plan with bath', build: studio },
  { id: 'empty', name: 'Blank canvas', desc: 'Start from scratch', build: empty },
];
export function loadTemplate(store, id) {
  const t = TEMPLATES.find(t => t.id === id) || TEMPLATES[0];
  store.reset(t.build);
}

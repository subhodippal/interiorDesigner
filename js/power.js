// Which items can be switched on / off (lights glow, fans spin).
export const LIGHTS = new Set(['arclamp', 'bulb', 'chandelier', 'desklamp', 'domelight', 'fairylights', 'floorlantern', 'lamp', 'lanternpend', 'ledpanel', 'pendant', 'sconce', 'tablelamp', 'trackspot', 'tubelight', 'wallbulb', 'walllight', 'wallsconce2']);
export const FANS = new Set(['ceilingfan', 'tablefan', 'pedfan', 'exhaustK']);
export const powerKind = type => (LIGHTS.has(type) ? 'light' : FANS.has(type) ? 'fan' : null);
export const isOn = it => it.on !== false;

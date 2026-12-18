export interface ItemHoverSpec {
  /** CSS @keyframes animation name defined in src/index.css */
  animationName: string;
  /** Duration in milliseconds */
  durationMs: number;
  /** CSS animation-timing-function */
  timingFunction: string;
  /** Iteration count ('1' plays once and holds final state, 'infinite' loops while hovered) */
  iterationCount: '1' | 'infinite';
  /** Per-item CSS transform-origin */
  transformOrigin: string;
  /** Optional shine sweep overlay masked to item alpha (spiky-mirror) */
  hasShineSweep?: boolean;
}

export const ITEM_HOVER_MAP: Record<string, ItemHoverSpec> = {
  'spring-table': {
    animationName: 'hover-spring-table',
    durationMs: 900,
    timingFunction: 'ease-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  'balloon-chair': {
    animationName: 'hover-balloon-chair',
    durationMs: 650,
    timingFunction: 'ease-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  'fur-sofa': {
    animationName: 'hover-fur-sofa',
    durationMs: 500,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 50%',
  },
  'garlic-bean-bag': {
    animationName: 'hover-garlic-bean-bag',
    durationMs: 650,
    timingFunction: 'ease-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  plush: {
    animationName: 'hover-plush',
    durationMs: 700,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  'knot-lamp': {
    animationName: 'hover-knot-lamp',
    durationMs: 500,
    timingFunction: 'linear',
    iterationCount: '1',
    transformOrigin: '50% 50%',
  },
  'cactus-lamp': {
    animationName: 'hover-cactus-lamp',
    durationMs: 1200,
    timingFunction: 'ease-in-out',
    iterationCount: 'infinite',
    transformOrigin: '50% 50%',
  },
  'spiky-mirror': {
    animationName: 'hover-spiky-mirror',
    durationMs: 700,
    timingFunction: 'ease-out',
    iterationCount: '1',
    transformOrigin: '50% 50%',
    hasShineSweep: true,
  },
  'flower-installation': {
    animationName: 'hover-flower-installation',
    durationMs: 900,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 50%',
  },
  'meadow-rug': {
    animationName: 'hover-meadow-rug',
    durationMs: 800,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 50%',
  },
  'macaroni-rug': {
    animationName: 'hover-macaroni-rug',
    durationMs: 600,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 50%',
  },
  'nail-clipper-rug': {
    animationName: 'hover-nail-clipper-rug',
    durationMs: 400,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 50%',
  },
  hammer: {
    animationName: 'hover-hammer',
    durationMs: 500,
    timingFunction: 'ease-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  'chair-table': {
    animationName: 'hover-chair-table',
    durationMs: 600,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 50%',
  },
  'sauna-tile-table': {
    animationName: 'hover-sauna-tile-table',
    durationMs: 500,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  'drawer-unit': {
    animationName: 'hover-drawer-unit',
    durationMs: 800,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  'grid-shelf': {
    animationName: 'hover-grid-shelf',
    durationMs: 400,
    timingFunction: 'steps(2, end)',
    iterationCount: '1',
    transformOrigin: '50% 50%',
  },
  'tuesday-glass': {
    animationName: 'hover-tuesday-glass',
    durationMs: 700,
    timingFunction: 'ease-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  'incense-holder': {
    animationName: 'hover-incense-holder',
    durationMs: 700,
    timingFunction: 'ease-in-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  'candle-set': {
    animationName: 'hover-candle-set',
    durationMs: 600,
    timingFunction: 'linear',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
  'tin-lighter': {
    animationName: 'hover-tin-lighter',
    durationMs: 300,
    timingFunction: 'ease-out',
    iterationCount: '1',
    transformOrigin: '50% 100%',
  },
};

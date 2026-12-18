export type RoomSlug =
  | 'living-room'
  | 'bedroom'
  | 'dining-room'
  | 'kitchen'
  | 'bathroom'
  | 'study'
  | 'entry';

export interface RoomCategory {
  slug: RoomSlug;
  label: string;
}

export const ROOMS: RoomCategory[] = [
  { slug: 'living-room', label: 'LIVING ROOM' },
  { slug: 'bedroom', label: 'BEDROOM' },
  { slug: 'dining-room', label: 'DINING ROOM' },
  { slug: 'kitchen', label: 'KITCHEN' },
  { slug: 'bathroom', label: 'BATHROOM' },
  { slug: 'study', label: 'STUDY' },
  { slug: 'entry', label: 'ENTRY' },
];

export function getRoomBySlug(slug: string | null | undefined): RoomCategory | undefined {
  if (!slug) return undefined;
  return ROOMS.find((room) => room.slug === slug);
}

export interface CatalogItem {
  id: string;
  name: string;
  price: string;
  room: RoomSlug;
  spec: string;
  description: string;
}

export interface ExhibitionItem extends CatalogItem {
  /** Exact base width relative to viewport width on landing canvas */
  widthVw: number;
  /** Minimum display width in px on very small mobile viewports */
  minWidthPx: number;
  /** Width / height aspect ratio of the item frame on the landing canvas */
  aspectRatio: number;
}

/** All 21 furniture & object catalog items in exact exhibition order */
export const CATALOG_ITEMS: CatalogItem[] = [
  {
    id: 'chair-table',
    name: 'Chair That Slots Into Table, 1 of 1',
    price: '₱52,400.00',
    room: 'dining-room',
    spec: 'Oak. Table 120 × 60 × 74 cm, chair seat 45 cm. 22 kg together.',
    description:
      'The chair slides into a gap cut into the table and sits flush on every side, so the two read as one block of wood. Pulling it back out requires hooking two fingers under the seat, which most people do wrong the first three times.',
  },
  {
    id: 'garlic-bean-bag',
    name: 'Garlic Bean Bag, Whole Unpeeled Bulb, Adult Size',
    price: '₱6,800.00',
    room: 'living-room',
    spec: 'Printed canvas, foam beads. 90 × 70 cm.',
    description:
      'Shaped like a full bulb of garlic with papery skin printed on the outside and a stem at the top. After someone stands up, the beads stay pressed into the shape of that person until the bag is shaken for about a minute.',
  },
  {
    id: 'balloon-chair',
    name: 'Chair Shaped Like a Long Balloon Twisted Into a Chair',
    price: '₱15,500.00',
    room: 'living-room',
    spec: 'Shiny inflatable plastic over a steel frame. 85 × 80 × 75 cm.',
    description:
      'Looks like the long balloon a party entertainer twists into a dog, except it is a chair and it holds one adult. The glossy surface squeaks against bare legs on warm days.',
  },
  {
    id: 'fur-sofa',
    name: 'Three-Seat Sofa, Fur 12 cm Deep',
    price: '₱68,000.00',
    room: 'living-room',
    spec: 'Polyester fur, foam, pine frame. 220 × 95 × 80 cm. 46 kg.',
    description:
      'The fur is long enough to lose a TV remote in. Sitting down takes about a second longer than on a normal sofa because the fur has to be pushed flat first.',
  },
  {
    id: 'spring-table',
    name: 'Table, One Spring Leg, Top Shaped Like a Button',
    price: '₱21,000.00',
    room: 'living-room',
    spec: 'Painted steel, thick metal coil. 70 cm wide, 72 cm tall.',
    description:
      'A blue button-shaped top, threaded with pink and cream cord through its four holes, sits on a single coil and tilts toward whichever side a cup is placed. A full glass of water set near the edge makes the top bob for several seconds before it settles or tips.',
  },
  {
    id: 'sauna-tile-table',
    name: 'Side Table Covered in Small Square Tiles, Sauna Style',
    price: '₱11,200.00',
    room: 'bedroom',
    spec: 'Ceramic tile, plywood, dark walnut drawer. 40 × 40 × 70 cm.',
    description:
      'A tall hollow column of small glossy tiles with a thick top, open at the front. The walnut drawer pulls out of the upper opening with no handle. Crumbs collect in the grout lines and need a damp cloth to remove.',
  },
  {
    id: 'drawer-unit',
    name: 'Drawer Unit, Taller Than a Door, in Many Colors',
    price: '₱74,999.00',
    room: 'bedroom',
    spec: 'Plywood, painted fronts, button handles. 50 × 40 × 220 cm.',
    description:
      'Nine drawers in nine colors, each with two button handles. The top three can only be reached from a stool, and nobody remembers what is in the pink one.',
  },
  {
    id: 'grid-shelf',
    name: 'Grid Shelf, 4 × 4, With a Colored Dot Where Four Corners Meet',
    price: '₱12,600.00',
    room: 'study',
    spec: 'Oak veneer plywood, paint. 100 × 100 × 28 cm. 17 kg.',
    description:
      'Sixteen open squares hold books and small objects. From the side the dots make the shelf look slightly bent, which stops once a book is placed in front of them.',
  },
  {
    id: 'cactus-lamp',
    name: 'Cactus Lamp, Three Slim Cacti in One Pot, 3 Brightness Settings',
    price: '₱4,480.00',
    room: 'bedroom',
    spec: 'Acrylic, LED, terracotta pot. 150, 120 and 95 cm tall. Phone-charger cable.',
    description:
      'Three slim cacti stand in one low pot, each glowing warm from the inside. The brightest of the three settings is about as bright as a phone screen in a dark bedroom, and it casts a warm circle on the ceiling.',
  },
  {
    id: 'knot-lamp',
    name: 'Table Lamp, One Steel Rod Tied Into a Knot',
    price: '₱7,300.00',
    room: 'study',
    spec: 'Plain steel, no paint. 45 cm tall. 3.2 kg.',
    description:
      'The knot sits in the middle of the rod and the bulb screws in at the top. The rod is thick enough that tying the knot took two people.',
  },
  {
    id: 'flower-installation',
    name: 'Wall Installation of One Very Large Abstract Flower, Wooden',
    price: '₱38,990.00',
    room: 'entry',
    spec: 'Plywood, matte paint. 160 × 120 cm, 18 mm thick.',
    description:
      'One flat wooden flower cut from a single sheet, with petals that run together into one wavy edge. White and baby blue, with a small orange center that sits off to one side. Hanging it takes two people and a ladder.',
  },
  {
    id: 'spiky-mirror',
    name: 'Standing Mirror, 14 Rounded Spikes, Steel Outline',
    price: '₱19,750.00',
    room: 'entry',
    spec: 'Glass, painted steel frame and stand. 170 × 70 cm.',
    description:
      'A tall mirror in dusty lavender, with a rounded comic-bubble outline of 14 soft points. Leans on a steel stand against a wall. The points catch on sleeves and bag straps, so it works best in a corner.',
  },
  {
    id: 'macaroni-rug',
    name: 'Rug of Two Elbow Macaroni, Slightly Overlapping',
    price: '₱9,990.00',
    room: 'kitchen',
    spec: 'Hand-tufted wool, cotton backing. 180 × 120 cm.',
    description:
      "Each piece is about as long as a grown man's arm. The curve of each noodle is the right height to catch a toe.",
  },
  {
    id: 'nail-clipper-rug',
    name: 'Rug Shaped Like a Nail Clipper, Open Position',
    price: '₱8,950.00',
    room: 'bathroom',
    spec: 'Hand-tufted wool. 150 × 60 cm.',
    description:
      'Woven in two shades of gray with the lever raised, as if about to be used. It does not clip anything.',
  },
  {
    id: 'meadow-rug',
    name: 'Meadow Rug, 9 Greens, 35 Flowers, 5 Bugs, 2 Worms',
    price: '₱14,500.00',
    room: 'bedroom',
    spec: 'Hand-tufted wool. 200 × 140 cm.',
    description:
      'Thirty-five flowers in four colors are spread unevenly across the grass. Near the edges sit five bugs, a ladybug, two bees and two beetles, and two worms somewhere in the pile. Visitors bend down to check whether any of them are real.',
  },
  {
    id: 'plush',
    name: 'Plush Creature, Big, Mild Confusion',
    price: '₱3,250.00',
    room: 'bedroom',
    spec: 'Polyester plush, recycled filling. 70 cm tall.',
    description:
      'A cream blob with two very long dark green legs and a blank, slightly awkward face. The eyes sit a little too far apart. Big enough to be a sofa pillow, which is how most people end up using it.',
  },
  {
    id: 'hammer',
    name: 'Hammer, Pink Painted Flowers, Glossy Heart Stickers, Wooden Handle',
    price: '₱612.50',
    room: 'entry',
    spec: 'Steel head, ash handle, paint, vinyl stickers. 330 mm. 560 g.',
    description:
      'Drives nails the same as any other hammer. The stickers start peeling at the edges after about a week of real use.',
  },
  {
    id: 'tuesday-glass',
    name: 'Drinking Glass With 6 Words About Tuesday',
    price: '₱1,111.00',
    room: 'dining-room',
    spec: 'Glass, printed text. 12 cm tall. 350 ml.',
    description:
      'Six words about Tuesday are printed at scattered spots across the surface and can be read in any order. They are easiest to read when the glass is empty.',
  },
  {
    id: 'incense-holder',
    name: 'Incense Holder Shaped Like a Lime, Stick Inserted at the Nub',
    price: '₱285.00',
    room: 'study',
    spec: 'Glazed ceramic. 9 × 6 cm.',
    description:
      'The stick goes into the small nub at the top of the lime and leans upward at a slight angle. Ash falls on the table around the base, so a plate underneath is recommended.',
  },
  {
    id: 'candle-set',
    name: 'Candle Set: One Folded Sock, One Rock',
    price: '₱590.00',
    room: 'bathroom',
    spec: 'Soy wax, cotton wick. Sock 12 × 6 × 4 cm. Rock 12 × 10 × 8 cm.',
    description:
      'The folded sock burns for about 14 hours and the rock for about 20. The rock looks real until its top starts to melt. The two never finish on the same evening.',
  },
  {
    id: 'tin-lighter',
    name: 'Tin Lighter, Etched Staircase to a Grassy Hill, No Color',
    price: '₱420.00',
    room: 'kitchen',
    spec: 'Bare tin-plated steel. 6 × 3.8 × 1.4 cm. Sold unfilled.',
    description:
      'A flip-top lighter engraved across the whole front with a staircase climbing a grassy hill under a few clouds. The engraving is plain metal, no color. Fingerprints show on the surface within a day.',
  },
];

const LANDING_LAYOUT_SPECS: Record<
  string,
  { widthVw: number; minWidthPx: number; aspectRatio: number }
> = {
  'meadow-rug': { widthVw: 0.34, minWidthPx: 110, aspectRatio: 1 },
  'fur-sofa': { widthVw: 0.32, minWidthPx: 104, aspectRatio: 1 },
  'flower-installation': { widthVw: 0.25, minWidthPx: 84, aspectRatio: 1 },
  'macaroni-rug': { widthVw: 0.22, minWidthPx: 74, aspectRatio: 1 },
  'balloon-chair': { widthVw: 0.21, minWidthPx: 72, aspectRatio: 1 },
  'garlic-bean-bag': { widthVw: 0.19, minWidthPx: 66, aspectRatio: 1 },
  'nail-clipper-rug': { widthVw: 0.18, minWidthPx: 64, aspectRatio: 1 },
  'chair-table': { widthVw: 0.17, minWidthPx: 60, aspectRatio: 1 },
  'spiky-mirror': { widthVw: 0.17, minWidthPx: 60, aspectRatio: 1 },
  plush: { widthVw: 0.16, minWidthPx: 58, aspectRatio: 1 },
  'spring-table': { widthVw: 0.14, minWidthPx: 52, aspectRatio: 1 },
  'grid-shelf': { widthVw: 0.13, minWidthPx: 50, aspectRatio: 1 },
  'sauna-tile-table': { widthVw: 0.11, minWidthPx: 46, aspectRatio: 1 },
  'knot-lamp': { widthVw: 0.11, minWidthPx: 46, aspectRatio: 1 },
  'cactus-lamp': { widthVw: 0.11, minWidthPx: 46, aspectRatio: 1 },
  hammer: { widthVw: 0.11, minWidthPx: 46, aspectRatio: 1 },
  'drawer-unit': { widthVw: 0.1, minWidthPx: 44, aspectRatio: 1 },
  'candle-set': { widthVw: 0.09, minWidthPx: 42, aspectRatio: 1 },
  'tuesday-glass': { widthVw: 0.07, minWidthPx: 38, aspectRatio: 1 },
  'incense-holder': { widthVw: 0.07, minWidthPx: 38, aspectRatio: 1 },
  'tin-lighter': { widthVw: 0.07, minWidthPx: 38, aspectRatio: 1 },
};

/** All 21 catalog items scattered on the landing exhibition canvas */
export const EXHIBITION_ITEMS: ExhibitionItem[] = CATALOG_ITEMS.filter(
  (item) => item.id in LANDING_LAYOUT_SPECS
).map((item) => ({
  ...item,
  ...LANDING_LAYOUT_SPECS[item.id],
}));

export function getItemById(id: string): CatalogItem | undefined {
  return CATALOG_ITEMS.find((item) => item.id === id);
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function shuffleWithSeed<T>(list: T[], rng: () => number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Picks `count` related items (same room first, then other rooms), stably shuffled by current item id */
export function getRelatedItems(currentItem: CatalogItem, count = 4): CatalogItem[] {
  let state = hashSeed(currentItem.id);
  const rng = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const sameRoom = CATALOG_ITEMS.filter(
    (it) => it.id !== currentItem.id && it.room === currentItem.room
  );
  const otherRooms = CATALOG_ITEMS.filter(
    (it) => it.id !== currentItem.id && it.room !== currentItem.room
  );

  return [...shuffleWithSeed(sameRoom, rng), ...shuffleWithSeed(otherRooms, rng)].slice(
    0,
    count
  );
}

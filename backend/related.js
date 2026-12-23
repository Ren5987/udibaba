// Which products belong together. Used by the "Similar products" section of the product page.
// To teach the shop a new kind of product, add one line to GOES_WITH below:
//   'kind of product|other name for it': ['things buyers add to it', 'another thing', ...]
// Words are matched after removing plurals (shoes = shoe), so write them naturally.

const FLUFF = new Set(['new', 'high', 'quality', 'best', 'hot', 'sale', 'original', 'free', 'shipping', 'custom',
  'customized', 'wholesale', 'factory', 'price', 'cheap', 'good', 'top', 'brand', 'branded', 'product', 'item',
  'pcs', 'piece', 'set', 'pack', 'lot', 'style', 'fashion', 'the', 'and', 'for', 'with', 'of', 'in', 'on', 'to',
  'an', 'from', 'by', 'arrival', 'latest', 'popular', 'premium', 'oem', 'odm', 'sample', 'supplier', 'direct']);

const stem = (w) => { // shoes -> shoe, watches -> watch, batteries -> battery
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && /(ch|sh|x|ss)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
};

export const words = (title) => [...new Set(String(title || '').toLowerCase().split(/[^\p{L}\p{N}]+/u)
  .filter((w) => w.length > 1 && !/^\d+$/.test(w) && !FLUFF.has(w)).map(stem))];

const GOES_WITH = {
  // Electronics
  'laptop|macbook|chromebook|ultrabook': ['laptop bag', 'laptop sleeve', 'laptop backpack', 'wireless mouse', 'mouse pad', 'laptop cooling pad', 'laptop stand', 'usb hub', 'usb-c adapter', 'hdmi cable', 'ethernet adapter', 'webcam', 'wireless keyboard', 'keyboard protector', 'screen protector', 'laptop cleaning kit', 'external ssd', 'usb flash drive', 'laptop charger', 'laptop battery', 'headphones', 'laptop speakers', 'surge protector', 'laptop lock', 'power bank', 'ram', 'ssd'],
  'desktop|pc|computer|workstation': ['monitor', 'wireless keyboard', 'wireless mouse', 'mouse pad', 'webcam', 'computer speakers', 'headset', 'ups', 'surge protector', 'hdmi cable', 'display cable', 'usb hub', 'ssd', 'ram', 'graphics card', 'computer case', 'cpu cooler', 'power supply', 'monitor stand', 'cable organizer'],
  'phone|smartphone|iphone|mobile phone': ['phone case', 'screen protector', 'phone charger', 'charging cable', 'wireless charger', 'power bank', 'earbuds', 'headphones', 'phone holder', 'phone stand', 'selfie stick', 'tripod', 'car charger', 'memory card', 'usb-c cable', 'smartwatch', 'bluetooth speaker'],
  'tablet|ipad': ['tablet case', 'tablet stand', 'screen protector', 'stylus pen', 'bluetooth keyboard', 'tablet charger', 'usb-c cable', 'headphones', 'tablet sleeve', 'memory card', 'power bank'],
  'camera|dslr|mirrorless|camcorder': ['camera bag', 'tripod', 'memory card', 'sd card', 'camera lens', 'lens cap', 'camera strap', 'camera battery', 'battery charger', 'camera flash', 'lens cleaning kit', 'gimbal', 'microphone', 'camera filter', 'card reader', 'camera case'],
  'tv|television|projector': ['tv wall mount', 'wall mount', 'hdmi cable', 'soundbar', 'remote control', 'tv stand', 'streaming stick', 'antenna', 'surge protector', 'projector screen', 'projector stand', 'speaker'],
  'earbuds|headphones|earphones|airpods|headset': ['earbud case', 'charging case', 'ear tips', 'charging cable', 'power bank', 'audio cable', 'headphone stand', 'bluetooth adapter', 'carrying case', 'usb-c adapter'],
  'smartwatch|watch|fitness tracker': ['watch strap', 'watch band', 'screen protector', 'charging dock', 'charging cable', 'watch case', 'watch box', 'earbuds'],
  'speaker|soundbar|amplifier': ['speaker stand', 'audio cable', 'bluetooth adapter', 'power adapter', 'microphone', 'subwoofer', 'speaker wire', 'wall mount'],
  'printer|scanner': ['ink cartridge', 'toner cartridge', 'printer paper', 'usb cable', 'label paper', 'photo paper', 'cleaning kit', 'paper roll'],
  'router|modem|wifi': ['ethernet cable', 'network switch', 'wifi extender', 'power adapter', 'ups', 'patch cable', 'antenna', 'surge protector'],
  'keyboard|mouse': ['mouse pad', 'wrist rest', 'keyboard cover', 'usb receiver', 'laptop stand', 'monitor', 'webcam', 'headset', 'usb hub'],
  'monitor|display': ['monitor stand', 'monitor arm', 'hdmi cable', 'display cable', 'webcam', 'wireless keyboard', 'wireless mouse', 'speaker', 'screen cleaner', 'screen protector', 'desk lamp'],
  'game console|playstation|xbox|nintendo|steam deck': ['game controller', 'gaming headset', 'charging dock', 'memory card', 'hdmi cable', 'carrying case', 'gaming chair', 'gaming mouse', 'gaming keyboard', 'capture card'],
  'solar panel|solar': ['solar inverter', 'solar battery', 'charge controller', 'mounting bracket', 'solar cable', 'mc4 connector', 'power station'],
  'bulb|lamp|lantern|chandelier': ['light bulb', 'lamp shade', 'switch', 'extension cord', 'lamp holder', 'dimmer', 'remote control', 'led strip', 'power adapter'],

  // Clothing, bags and accessories
  'shoe|sneaker|boot|sandal|slipper|loafer|heel': ['sock', 'shoe lace', 'insole', 'shoe cleaner', 'shoe polish', 'shoe brush', 'shoe bag', 'shoe rack', 'shoe horn', 'waterproof spray', 'shoe box', 'shoe care kit'],
  'shirt|tshirt|hoodie|sweater|jacket|coat|dress|blouse|polo': ['jean', 'pant', 'cap', 'hat', 'belt', 'scarf', 'sock', 'sneaker', 'backpack', 'sunglasses', 'wallet', 'watch', 'hanger', 'garment bag'],
  'jean|pant|trouser|legging|skirt': ['shirt', 'belt', 'sneaker', 'sock', 'wallet', 'jacket', 'hoodie', 'tshirt'],
  'cap|hat|beanie|snapback': ['sunglasses', 'scarf', 'glove', 'hoodie', 'shirt', 'hat clip', 'cap organizer', 'hat box', 'cap cleaner', 'sweatband'],
  'bag|backpack|handbag|luggage|suitcase': ['bag organizer', 'luggage tag', 'travel pouch', 'padlock', 'rain cover', 'water bottle', 'travel pillow', 'packing cube', 'key chain', 'card holder'],
  'sunglasses|eyeglasses|spectacle': ['glasses case', 'lens cleaning cloth', 'glasses chain', 'contact lens', 'eyewear strap'],
  'necklace|bracelet|earring|jewelry|jewellery|pendant': ['jewelry box', 'jewelry organizer', 'gift box', 'chain', 'cleaning cloth', 'display stand'],

  // Home and kitchen
  'mug|cup|tumbler|flask|thermos|teapot|kettle': ['coaster', 'tea', 'coffee', 'spoon', 'cup lid', 'mug warmer', 'tea infuser', 'gift box', 'water bottle', 'cleaning brush'],
  'pan|pot|cookware|wok|frying pan': ['spatula', 'cooking utensil', 'pot lid', 'cutting board', 'oven mitt', 'apron', 'pot holder', 'dish rack', 'ladle', 'kitchen knife'],
  'knife|knives|cleaver': ['cutting board', 'knife sharpener', 'knife block', 'apron', 'kitchen scissors', 'peeler'],
  'blender|mixer|juicer|food processor': ['blender bottle', 'replacement blade', 'measuring cup', 'cleaning brush', 'mixing bowl', 'glass jar', 'spatula', 'storage container'],
  'sofa|couch|armchair|chair': ['cushion', 'throw blanket', 'chair cushion', 'chair cover', 'coffee table', 'rug', 'floor lamp', 'side table', 'footrest'],
  'bed|mattress': ['bed sheet', 'pillow', 'mattress protector', 'blanket', 'duvet', 'pillow case', 'bedside lamp', 'bed frame', 'comforter'],
  'table|desk': ['desk lamp', 'desk organizer', 'desk mat', 'monitor stand', 'chair', 'table cloth', 'table lamp', 'cable organizer', 'footrest'],
  'plant|seed|flower pot|garden': ['flower pot', 'fertilizer', 'garden tool', 'watering can', 'soil', 'grow light', 'plant stand', 'garden gloves', 'sprayer'],

  // Food and drink
  'coffee|espresso': ['coffee mug', 'mug', 'coffee grinder', 'coffee filter', 'french press', 'milk frother', 'coffee maker', 'coffee machine', 'sugar', 'cup', 'thermos'],
  'tea|matcha': ['teapot', 'tea infuser', 'tea cup', 'kettle', 'honey', 'sugar', 'tea tin', 'mug'],
  'chocolate|biscuit|cookie|snack|candy': ['gift box', 'coffee', 'tea', 'milk', 'nuts', 'dried fruit', 'snack box'],
  'rice|flour|noodle|pasta|lentil': ['cooking oil', 'spice', 'sauce', 'salt', 'sugar', 'rice cooker', 'pressure cooker', 'cooking pot', 'masala'],

  // Beauty
  'cream|moisturizer|serum|lotion|cleanser|toner|sunscreen|skincare': ['face wash', 'face mask', 'lip balm', 'cotton pad', 'face roller', 'makeup remover', 'sheet mask', 'eye gel', 'body scrub', 'hair oil'],
  'lipstick|foundation|mascara|eyeshadow|eyeliner|makeup|concealer|blush': ['makeup brush', 'makeup bag', 'makeup remover', 'beauty blender', 'makeup sponge', 'makeup mirror', 'false eyelashes', 'nail polish', 'setting spray', 'lip liner', 'brush cleaner'],
  'shampoo|conditioner|hair dryer|hair straightener|hair curler': ['hair oil', 'hair brush', 'comb', 'hair mask', 'hair clip', 'hair serum', 'hair towel', 'heat protectant', 'hair spray'],
  'perfume|fragrance|cologne': ['perfume bottle', 'gift box', 'body lotion', 'deodorant', 'body mist', 'atomizer', 'shower gel', 'perfume case'],

  // Tools and machinery
  'drill|screwdriver|hammer|wrench|saw|plier|angle grinder|power tool': ['drill bit', 'screw', 'anchor', 'safety glasses', 'work gloves', 'tool box', 'tool bag', 'measuring tape', 'extension cord', 'battery', 'charger', 'saw blade', 'sandpaper', 'spirit level', 'tool belt', 'cutting disc', 'grinding disc'],
  'welding machine|welder|welding': ['welding mask', 'welding helmet', 'welding rod', 'welding gloves', 'electrode', 'welding wire', 'earth clamp', 'safety glasses', 'protective clothing'],
  'generator|compressor|pump|engine': ['hose', 'engine oil', 'filter', 'fuel can', 'extension cord', 'pressure gauge', 'spark plug', 'air filter', 'cover', 'wheel kit'],
  'sewing machine|embroidery machine|overlock': ['sewing needle', 'thread', 'bobbin', 'fabric scissors', 'sewing kit', 'measuring tape', 'pin cushion', 'machine oil', 'presser foot'],

  // Everything else
  'car|motorcycle|vehicle': ['car charger', 'phone holder', 'seat cover', 'floor mat', 'dash cam', 'car vacuum', 'air freshener', 'tire inflator', 'jump starter', 'steering wheel cover', 'sunshade', 'car cover', 'helmet'],
  'bicycle|bike|cycling': ['helmet', 'bike lock', 'bike light', 'water bottle', 'bike pump', 'bike bag', 'cycling gloves', 'repair kit', 'bike stand', 'bike bell'],
  'yoga|dumbbell|treadmill|kettlebell|fitness|gym': ['yoga mat', 'resistance band', 'water bottle', 'gym bag', 'towel', 'yoga block', 'jump rope', 'weight bench', 'foam roller', 'gym gloves'],
  'baby|stroller|diaper|infant': ['diaper bag', 'baby bottle', 'pacifier', 'baby blanket', 'baby wipes', 'baby carrier', 'changing mat', 'baby monitor', 'bib', 'baby clothes'],
  'dog|cat|pet': ['pet bowl', 'pet leash', 'pet collar', 'pet bed', 'pet toy', 'pet food', 'pet carrier', 'grooming brush', 'litter box', 'pet shampoo'],
  'toy|puzzle|doll|lego': ['battery', 'gift box', 'storage box', 'toy storage', 'gift wrap', 'play mat'],
  'pencil|marker|notebook|diary|journal|stationery': ['notebook', 'pencil case', 'eraser', 'sharpener', 'ruler', 'highlighter', 'sticky notes', 'planner', 'paper clips', 'stapler', 'file folder'],
};

const RULES = Object.entries(GOES_WITH).map(([names, items]) => ({
  names: names.split('|').map(words).filter((w) => w.length),
  items: items.map(words).filter((w) => w.length),
}));

const has = (tokens, need) => need.length > 0 && need.every((w) => tokens.includes(w));
// A title is "a laptop" when it says laptop, but "Laptop Bag" is a bag, not a laptop
const isKind = (rule, tokens) =>
  rule.names.some((n) => has(tokens, n)) && !rule.items.some((it) => it.length > 1 && has(tokens, it));


// pool: products the buyer may see. bought: Map(productId -> number of different buyers who bought both)
export function recommend(p, pool, bought = new Map()) {
  const mine = words(p.title);
  const head = mine.at(-1);
  const myKinds = RULES.filter((r) => isKind(r, mine));
  // kinds this product is an add-on for (a mouse -> laptops and desktops)
  const parents = RULES
    .filter((r) => !myKinds.includes(r))
    .map((r) => ({ r, size: Math.max(0, ...r.items.filter((it) => (it.length > 1 ? has(mine, it) : it[0] === head)).map((it) => it.length)) }))
    .filter((x) => x.size > 0)
    .sort((a, b) => b.size - a.size)
    .slice(0, 3)
    .map((x) => x.r);

  const similar = [];
  const together = [];
  const others = []; // same category, used only to fill a short list
  for (const c of pool) {
    const t = words(c.title);
    const shared = mine.filter((w) => t.includes(w)).length;
    const sameKind = myKinds.some((r) => isKind(r, t));
    const sameItem = RULES.some((r) => r.items.some((it) => it.length > 1 && has(mine, it) && has(t, it)));
    // for kinds we do not know yet: the last word of one title (e.g. "shoes") appears in the other
    const sameWord = !myKinds.length && !!head && t.length > 0 && (t.includes(head) || mine.includes(t.at(-1)));

    if (sameKind || sameItem || sameWord || shared >= 3) {
      similar.push({ c, score: shared * 2 + (sameKind ? 8 : 0) + (sameItem ? 6 : 0) + (sameWord ? 5 : 0) + (c.category === p.category ? 1 : 0) });
      continue;
    }

    let fit = 0;
    for (const r of myKinds) for (const it of r.items) if (has(t, it)) fit = Math.max(fit, it.length * 3);
    if (parents.some((r) => isKind(r, t))) fit = Math.max(fit, 4);
    const buyers = bought.get(String(c._id)) || 0;
    const score = (buyers >= 2 ? buyers * 10 : 0) + fit; // one buyer alone may be a coincidence
    if (score > 0) together.push({ c, score });
    else if (c.category === p.category) others.push(c);
  }

  const top = (list, n) => list.sort((a, b) => b.score - a.score).slice(0, n).map((x) => x.c);
  const result = [
    ...top(similar, 50).map((c) => ({ ...c, relation: 'similar' })),
    ...top(together, 10).map((c) => ({ ...c, relation: 'together' })),
  ];
  // fewer than 8 matches: fill up with the newest products from the same category
  const missing = Math.max(0, 8 - result.length);
  return [...result, ...others.slice(0, missing).map((c) => ({ ...c, relation: 'similar' }))];
}
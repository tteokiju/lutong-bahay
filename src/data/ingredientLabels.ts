import type { IngredientId } from '../types'

export interface IngredientLabelInfo {
  englishName: string
  filipinoName?: string
}

/**
 * Bilingual English + Filipino ingredient dictionary used for hover labels
 * (`English Name` *(filipinoName)*) across the prep dock, cooking scene, and plating tray.
 */
export const INGREDIENT_LABELS: Record<IngredientId, IngredientLabelInfo> = {
  // Produce & aromatics
  garlic: { englishName: 'Garlic', filipinoName: 'bawang' },
  'garlic-chips': { englishName: 'Toasted garlic', filipinoName: 'tostadong bawang' },
  tomato: { englishName: 'Tomato', filipinoName: 'kamatis' },
  'tomato-wedge': { englishName: 'Tomato wedges', filipinoName: 'hiniwang kamatis' },
  onion: { englishName: 'Red onion', filipinoName: 'sibuyas' },
  'onion-half': { englishName: 'Onion half', filipinoName: 'sibuyas' },
  'onion-slices': { englishName: 'Sliced onion', filipinoName: 'hiniwang sibuyas' },
  carrot: { englishName: 'Carrot', filipinoName: 'karot' },
  'carrot-bits': { englishName: 'Diced carrot', filipinoName: 'tinadtad na karot' },
  ginger: { englishName: 'Ginger root', filipinoName: 'luya' },
  'ginger-slices': { englishName: 'Sliced ginger', filipinoName: 'hiniwang luya' },
  papaya: { englishName: 'Green papaya', filipinoName: 'hilaw na papaya' },
  'papaya-wedge': { englishName: 'Green papaya wedges', filipinoName: 'papaya' },
  potato: { englishName: 'Potato', filipinoName: 'patatas' },
  'potato-cube': { englishName: 'Potato cubes', filipinoName: 'patatas' },
  'bell-pepper': { englishName: 'Bell pepper', filipinoName: 'siling kampana' },
  'bell-pepper-strip': { englishName: 'Bell pepper strips', filipinoName: 'siling kampana' },
  'eggplant-whole': { englishName: 'Eggplant', filipinoName: 'talong' },
  'eggplant-charred': { englishName: 'Grilled eggplant', filipinoName: 'inihaw na talong' },
  'eggplant-slice': { englishName: 'Eggplant slices', filipinoName: 'talong' },
  'eggplant-omelet': { englishName: 'Eggplant omelet', filipinoName: 'tortang talong' },
  'saba-whole': { englishName: 'Sweet plantain', filipinoName: 'saging na saba' },
  banana: { englishName: 'Sweetened plantain', filipinoName: 'minatamis na saba' },
  radish: { englishName: 'White radish', filipinoName: 'labanos' },
  okra: { englishName: 'Okra', filipinoName: 'okra' },
  kangkong: { englishName: 'Water spinach', filipinoName: 'kangkong' },
  pechay: { englishName: 'Bok choy', filipinoName: 'pechay' },
  cabbage: { englishName: 'Cabbage', filipinoName: 'repolyo' },
  malunggay: { englishName: 'Moringa leaves', filipinoName: 'malunggay' },
  sitaw: { englishName: 'String beans', filipinoName: 'sitaw' },
  corn: { englishName: 'Sweet corn cob', filipinoName: 'mais' },
  calamansi: { englishName: 'Philippine lime', filipinoName: 'calamansi' },
  scallions: { englishName: 'Spring onions', filipinoName: 'sibuyas na mura' },
  'bay-leaf': { englishName: 'Bay leaf', filipinoName: 'dahon ng laurel' },
  peppercorns: { englishName: 'Black peppercorns', filipinoName: 'pamintang buo' },
  chili: { englishName: 'Red bird’s eye chili', filipinoName: 'siling labuyo' },
  'chili-green': { englishName: 'Long green chili', filipinoName: 'siling pansigang' },
  'chili-rings': { englishName: 'Sliced chilies', filipinoName: 'hiniwang sili' },
  mint: { englishName: 'Mint leaf', filipinoName: 'yerba buena' },

  // Proteins & eggs
  'chicken-raw': { englishName: 'Raw chicken', filipinoName: 'manok' },
  chicken: { englishName: 'Braised chicken', filipinoName: 'manok' },
  'pork-belly-raw': { englishName: 'Raw pork belly', filipinoName: 'liempo' },
  'pork-belly': { englishName: 'Braised pork belly', filipinoName: 'liempo' },
  'pork-rib': { englishName: 'Pork ribs', filipinoName: 'tadyang ng baboy' },
  'pork-slab': { englishName: 'Pork belly slab', filipinoName: 'liempo' },
  'pork-grilled': { englishName: 'Grilled pork', filipinoName: 'inihaw na baboy' },
  'pork-bits': { englishName: 'Chopped crispy pork', filipinoName: 'tinadtad na baboy' },
  'ground-pork': { englishName: 'Ground pork', filipinoName: 'giniling na baboy' },
  'beef-shank': { englishName: 'Beef marrow shank', filipinoName: 'bulalo' },
  oxtail: { englishName: 'Beef oxtail', filipinoName: 'buntot ng baka' },
  'beef-tapa-raw': { englishName: 'Marinated beef', filipinoName: 'hilaw na tapa' },
  'beef-tapa': { englishName: 'Cured beef', filipinoName: 'tapa' },
  'beef-cube-raw': { englishName: 'Raw beef chuck', filipinoName: 'karne ng baka' },
  'beef-cube': { englishName: 'Stewed beef', filipinoName: 'karne ng baka' },
  shrimp: { englishName: 'Shrimp', filipinoName: 'hipon' },
  chicharon: { englishName: 'Pork cracklings', filipinoName: 'chicharon' },
  egg: { englishName: 'Fresh egg', filipinoName: 'itlog' },
  'egg-yolk': { englishName: 'Egg yolk', filipinoName: 'pula ng itlog' },
  'egg-half': { englishName: 'Hard-boiled egg', filipinoName: 'nilagang itlog' },
  'egg-sunny': { englishName: 'Sunny-side egg', filipinoName: 'pritong itlog' },

  // Grains, noodles & rolls
  rice: { englishName: 'Steamed white rice', filipinoName: 'kanin' },
  'garlic-rice': { englishName: 'Garlic fried rice', filipinoName: 'sinangag' },
  'lumpia-raw': { englishName: 'Raw spring roll', filipinoName: 'lumpia' },
  lumpia: { englishName: 'Crispy spring roll', filipinoName: 'lumpiang shanghai' },
  'turon-raw': { englishName: 'Wrapped banana roll', filipinoName: 'hilaw na turon' },
  turon: { englishName: 'Caramelized banana roll', filipinoName: 'turon' },
  'canton-noodles': { englishName: 'Stir-fry egg noodles', filipinoName: 'pancit canton' },
  'palabok-noodles': { englishName: 'Rice noodles', filipinoName: 'bihon' },

  // Sweets, sauces & halo-halo mix-ins
  ice: { englishName: 'Shaved ice', filipinoName: 'kinaskas na yelo' },
  'red-beans': { englishName: 'Sweet red beans', filipinoName: 'minatamis na monggo' },
  nata: { englishName: 'Coconut gel', filipinoName: 'nata de coco' },
  kaong: { englishName: 'Sugar palm fruit', filipinoName: 'kaong' },
  gulaman: { englishName: 'Agar jelly cubes', filipinoName: 'gulaman' },
  'pandan-jelly': { englishName: 'Pandan jelly', filipinoName: 'pandan gulaman' },
  'buko-strips': { englishName: 'Young coconut strips', filipinoName: 'buko' },
  ube: { englishName: 'Purple yam jam', filipinoName: 'ube halaya' },
  'flan-slice': { englishName: 'Caramel custard slice', filipinoName: 'leche flan' },
  'ice-cream': { englishName: 'Ube ice cream', filipinoName: 'sorbetes' },
  pinipig: { englishName: 'Toasted rice crisps', filipinoName: 'pinipig' },
  'brown-sugar': { englishName: 'Brown sugar', filipinoName: 'asukal na pula' },
  'cheese-grated': { englishName: 'Grated cheese', filipinoName: 'keso' },
  peanuts: { englishName: 'Roasted peanuts', filipinoName: 'mani' },
  bagoong: { englishName: 'Shrimp paste', filipinoName: 'bagoong alamang' },
  'chili-sauce': { englishName: 'Sweet chili sauce', filipinoName: 'sawsawan' },
  'caramel-drip': { englishName: 'Caramel syrup', filipinoName: 'arnibal' },
  langka: { englishName: 'Ripe jackfruit', filipinoName: 'langka' },
  macapuno: { englishName: 'Sweet coconut strings', filipinoName: 'macapuno' },
  cherry: { englishName: 'Sweet cherry', filipinoName: 'seresa' },

  // Drinks
  'iced-kape': { englishName: 'Iced coffee', filipinoName: 'kapeng barako' },
  'calamansi-juice': { englishName: 'Lime juice', filipinoName: 'calamansi juice' },
  'sago-gulaman': { englishName: 'Pearl & jelly cooler', filipinoName: 'sago’t gulaman' },
  tsokolate: { englishName: 'Tablea hot chocolate', filipinoName: 'tsokolate eh' },
  'buko-juice': { englishName: 'Fresh coconut water', filipinoName: 'buko juice' },

  // Table accessories
  'potted-plant': { englishName: 'Potted herb', filipinoName: 'halaman' },
  'scented-candle': { englishName: 'Warm candle', filipinoName: 'kandila' },
  'mini-vase': { englishName: 'Flower vase', filipinoName: 'plorera' },
  'cutlery-set': { englishName: 'Spoon & fork', filipinoName: 'kutsara at tinidor' },
  'linen-napkin': { englishName: 'Table napkin', filipinoName: 'serbilyeta' },
  'ceramic-coaster': { englishName: 'Ceramic coaster', filipinoName: 'patungan ng baso' },
  'woven-coaster': { englishName: 'Rattan coaster', filipinoName: 'banig coaster' },
  'salt-pepper': { englishName: 'Salt & pepper', filipinoName: 'asin at paminta' },
  'soy-cruet': { englishName: 'Soy sauce cruet', filipinoName: 'toyo' },
  'vintage-radio': { englishName: 'Kitchen radio', filipinoName: 'radyo' },
  'polaroid-frame': { englishName: 'Photo snapshot', filipinoName: 'litrato' },
}

export function getIngredientLabel(id: IngredientId): IngredientLabelInfo {
  return INGREDIENT_LABELS[id] || { englishName: id.replace(/-/g, ' ') }
}

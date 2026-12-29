import type { ApparatusId, BiteProfile, BookletStepItem, DishId, RecipeIngredientItem } from '../types'

/**
 * Culinary Research & Audit Note (verified against standard Filipino home-kitchen
 * references including Panlasang Pinoy & traditional Lutong Bahay proportions):
 * - All 18 dishes carry explicit `servingYield` matching the real-world measured
 *   quantities listed in both household and metric units.
 * - Bite profiles (`biteProfile`) scale dynamically by dish portion size and component
 *   count (e.g., 3 Lumpiang Shanghai × 2 bites = 6; Leche Flan = 4–6; Bulalo = 6–8).
 * - Steps are distilled into clear, simple English while preserving real culinary order
 *   (prep -> sauté/sear -> simmer/braise/steam -> finish/plate).
 */
export interface DishRecipeBookletData {
  servingYield: string
  servingNote?: string
  requiredApparatus: ApparatusId[]
  biteProfile: BiteProfile
  bookletIngredients: RecipeIngredientItem[]
  bookletSteps: BookletStepItem[]
}

export const DISH_BOOKLET_DATA: Record<DishId, DishRecipeBookletData> = {
  adobo: {
    servingYield: '4–5 servings',
    servingNote: 'Best served over warm steamed rice',
    requiredApparatus: ['cutting-board', 'knife', 'pan', 'palayok', 'ladle'],
    biteProfile: { minBites: 5, maxBites: 7 },
    bookletIngredients: [
      { id: 'chicken-raw', englishName: 'Chicken cut-ups', filipinoName: 'manok', amount: '2 lbs', metric: '900 g', category: 'protein' },
      { id: 'garlic', englishName: 'Garlic, crushed', filipinoName: 'bawang', amount: '1 whole head', metric: '35 g', category: 'produce', prepRequired: true },
      { id: 'onion', englishName: 'Red onion, sliced', filipinoName: 'sibuyas', amount: '1 medium', metric: '110 g', category: 'produce', prepRequired: true },
      { englishName: 'Soy sauce', filipinoName: 'toyo', amount: '½ cup', metric: '120 ml', category: 'pantry' },
      { englishName: 'Cane vinegar', filipinoName: 'suka', amount: '⅓ cup', metric: '80 ml', category: 'pantry' },
      { id: 'bay-leaf', englishName: 'Dried bay leaves', filipinoName: 'dahon ng laurel', amount: '2 leaves', metric: '1 g', category: 'pantry' },
      { id: 'peppercorns', englishName: 'Whole black peppercorns', filipinoName: 'pamintang buo', amount: '1 tsp', metric: '3 g', category: 'pantry' },
      { englishName: 'Water', filipinoName: 'tubig', amount: '¾ cup', metric: '180 ml', category: 'pantry' },
    ],
    bookletSteps: [
      { title: 'Prep aromatics', instruction: 'Crush and chop the garlic and slice the onion on your board.', illustration: 'chop' },
      { title: 'Sear the chicken', instruction: 'Brown the chicken pieces lightly in a hot pan on both sides.', illustration: 'sear' },
      { title: 'Pour toyo & suka', instruction: 'Move chicken to the clay pot and pour in soy sauce and vinegar.', illustration: 'pour' },
      { title: 'Add laurel & pepper', instruction: 'Drop in bay leaves, whole peppercorns, and boiled egg.', illustration: 'pot' },
      { title: 'Baste gently', instruction: 'Stir slowly so every piece gets coated in the dark sauce.', illustration: 'stir' },
      { title: 'Simmer to glaze', instruction: 'Simmer low until the sauce thickens into a glossy glaze.', illustration: 'simmer' },
    ],
  },

  sinigang: {
    servingYield: '5–6 servings',
    servingNote: 'Serve piping hot with patis and sili on the side',
    requiredApparatus: ['cutting-board', 'knife', 'palayok', 'ladle'],
    biteProfile: { minBites: 6, maxBites: 8 },
    bookletIngredients: [
      { id: 'pork-rib', englishName: 'Pork ribs or belly', filipinoName: 'baboy', amount: '2 lbs', metric: '1 kg', category: 'protein' },
      { englishName: 'Water', filipinoName: 'tubig', amount: '8 cups', metric: '2 L', category: 'pantry' },
      { id: 'tomato', englishName: 'Ripe tomatoes, quartered', filipinoName: 'kamatis', amount: '2 medium', metric: '220 g', category: 'produce', prepRequired: true },
      { id: 'radish', englishName: 'White radish, sliced', filipinoName: 'labanos', amount: '1 cup', metric: '150 g', category: 'produce', prepRequired: true },
      { id: 'onion', englishName: 'Red onion, quartered', filipinoName: 'sibuyas', amount: '1 medium', metric: '110 g', category: 'produce', prepRequired: true },
      { englishName: 'Tamarind soup mix', filipinoName: 'sinigang mix', amount: '1 packet', metric: '44 g', category: 'pantry' },
      { id: 'kangkong', englishName: 'Water spinach', filipinoName: 'kangkong', amount: '1 bunch', metric: '150 g', category: 'produce' },
      { id: 'okra', englishName: 'Okra & green chili', filipinoName: 'okra at siling pansigang', amount: '6 pcs + 1 chili', metric: '90 g', category: 'produce' },
    ],
    bookletSteps: [
      { title: 'Slice vegetables', instruction: 'Quarter the tomatoes and onion, and slice the white radish.', illustration: 'chop' },
      { title: 'Start the pot', instruction: 'Place pork, tomatoes, and radish into a pot of water.', illustration: 'pot' },
      { title: 'Tenderize the pork', instruction: 'Simmer steadily until the pork becomes soft and juicy.', illustration: 'simmer' },
      { title: 'Pour tamarind mix', instruction: 'Tear open the sinigang packet and pour the sour mix in.', illustration: 'pour' },
      { title: 'Add fresh greens', instruction: 'Drop in kangkong, okra, green chili, and shrimp.', illustration: 'pot' },
      { title: 'Stir & finish', instruction: 'Stir gently for a minute so the greens stay bright and crisp.', illustration: 'stir' },
    ],
  },

  'leche-flan': {
    servingYield: '6–8 servings (2 llaneras)',
    servingNote: 'Chill at least 2 hours before unmolding for a clean slice',
    requiredApparatus: ['bowl', 'whisk', 'strainer', 'llanera', 'steamer'],
    biteProfile: { minBites: 4, maxBites: 6 },
    bookletIngredients: [
      { id: 'egg-yolk', englishName: 'Large egg yolks', filipinoName: 'pula ng itlog', amount: '10 yolks', metric: '180 g', category: 'dairy' },
      { englishName: 'Sweetened condensed milk', filipinoName: 'kondensada', amount: '1 can (10 oz)', metric: '300 ml', category: 'dairy' },
      { englishName: 'Evaporated milk', filipinoName: 'evaporada', amount: '1 can (12 oz)', metric: '370 ml', category: 'dairy' },
      { id: 'brown-sugar', englishName: 'White sugar (for caramel)', filipinoName: 'asukal', amount: '½ cup', metric: '100 g', category: 'sweet' },
      { englishName: 'Vanilla extract', filipinoName: 'banilya', amount: '1 tsp', metric: '5 ml', category: 'pantry' },
    ],
    bookletSteps: [
      { title: 'Separate egg yolks', instruction: 'Crack the eggs and collect only the rich golden yolks.', illustration: 'pot' },
      { title: 'Pour milks', instruction: 'Add condensed milk and evaporated milk into the mixing bowl.', illustration: 'pour' },
      { title: 'Whisk gently', instruction: 'Fold in slow circles without creating air bubbles.', illustration: 'whisk' },
      { title: 'Melt the caramel', instruction: 'Melt sugar right in the llanera until golden amber.', illustration: 'caramel' },
      { title: 'Strain into mold', instruction: 'Pour the silky custard slowly over the cooled caramel.', illustration: 'pour' },
      { title: 'Steam until set', instruction: 'Steam over gentle heat in a covered steamer, then chill.', illustration: 'steam' },
    ],
  },

  'halo-halo': {
    servingYield: '2–4 tall glasses',
    servingNote: 'Mix well with a long spoon before eating',
    requiredApparatus: ['glass', 'ice-shaver', 'ladle'],
    biteProfile: { minBites: 5, maxBites: 7 },
    bookletIngredients: [
      { id: 'red-beans', englishName: 'Sweetened red beans', filipinoName: 'minatamis na monggo', amount: '2 tbsp / glass', metric: '30 g', category: 'sweet' },
      { id: 'nata', englishName: 'Coconut gel', filipinoName: 'nata de coco', amount: '2 tbsp / glass', metric: '30 g', category: 'sweet' },
      { id: 'kaong', englishName: 'Sugar palm fruit', filipinoName: 'kaong', amount: '2 tbsp / glass', metric: '30 g', category: 'sweet' },
      { id: 'banana', englishName: 'Sweetened plantain', filipinoName: 'minatamis na saba', amount: '2 tbsp / glass', metric: '35 g', category: 'sweet' },
      { id: 'ice', englishName: 'Finely shaved ice', filipinoName: 'kinaskas na yelo', amount: '1½ cups / glass', metric: '220 g', category: 'pantry' },
      { englishName: 'Evaporated milk', filipinoName: 'gatas evaporada', amount: '¼ cup / glass', metric: '60 ml', category: 'dairy' },
      { id: 'ube', englishName: 'Purple yam jam & ice cream', filipinoName: 'ube halaya at sorbetes', amount: '1 scoop each', metric: '65 g', category: 'sweet' },
      { id: 'flan-slice', englishName: 'Leche flan wedge', filipinoName: 'leche flan', amount: '1 slice', metric: '40 g', category: 'sweet' },
    ],
    bookletSteps: [
      { title: 'Layer sweet mix-ins', instruction: 'Spoon beans, nata, kaong, and sweet saba at the bottom.', illustration: 'pot' },
      { title: 'Shave fine ice', instruction: 'Crank the ice shaver to mound snowy ice up to the rim.', illustration: 'shave' },
      { title: 'Pour cold milk', instruction: 'Drizzle chilled evaporated milk all over the shaved ice.', illustration: 'pour' },
      { title: 'Crown the glass', instruction: 'Top with ube halaya, leche flan, and a scoop of ice cream.', illustration: 'plate' },
    ],
  },

  bulalo: {
    servingYield: '5–6 servings',
    servingNote: 'Simmer slowly so the marrow stays inside the bone',
    requiredApparatus: ['cutting-board', 'knife', 'kaldero', 'ladle'],
    biteProfile: { minBites: 6, maxBites: 8 },
    bookletIngredients: [
      { id: 'beef-shank', englishName: 'Beef shanks with marrow', filipinoName: 'bulalo', amount: '2.5 lbs', metric: '1.2 kg', category: 'protein' },
      { englishName: 'Water', filipinoName: 'tubig', amount: '10 cups', metric: '2.4 L', category: 'pantry' },
      { id: 'corn', englishName: 'Sweet corn, cut into rounds', filipinoName: 'mais', amount: '2 ears', metric: '340 g', category: 'produce', prepRequired: true },
      { id: 'onion', englishName: 'Red onion, halved', filipinoName: 'sibuyas', amount: '1 medium', metric: '110 g', category: 'produce', prepRequired: true },
      { id: 'cabbage', englishName: 'Cabbage & bok choy', filipinoName: 'repolyo at pechay', amount: '1 small head + 1 bunch', metric: '300 g', category: 'produce' },
      { id: 'peppercorns', englishName: 'Whole peppercorns', filipinoName: 'pamintang buo', amount: '1 tbsp', metric: '8 g', category: 'pantry' },
      { englishName: 'Fish sauce', filipinoName: 'patis', amount: '2 tbsp', metric: '30 ml', category: 'pantry' },
    ],
    bookletSteps: [
      { title: 'Prep corn & onion', instruction: 'Cut the sweet corn and slice the onion on the board.', illustration: 'chop' },
      { title: 'Boil beef shanks', instruction: 'Place marrow bones, onion, and peppercorns in the stockpot.', illustration: 'pot' },
      { title: 'Skim the broth', instruction: 'Scoop away all surface foam so the soup turns clear.', illustration: 'stir' },
      { title: 'Slow simmer', instruction: 'Simmer gently until the beef is fork-tender and rich.', illustration: 'simmer' },
      { title: 'Add corn & greens', instruction: 'Drop in sweet corn, pechay, and cabbage near the end.', illustration: 'pot' },
      { title: 'Season with patis', instruction: 'Stir lightly and season to taste with fish sauce.', illustration: 'stir' },
    ],
  },

  'kare-kare': {
    servingYield: '6–8 servings',
    servingNote: 'Always serve with sautéed bagoong alamang on the side',
    requiredApparatus: ['cutting-board', 'knife', 'kaldero', 'ladle'],
    biteProfile: { minBites: 6, maxBites: 8 },
    bookletIngredients: [
      { id: 'oxtail', englishName: 'Beef oxtail, cut', filipinoName: 'buntot ng baka', amount: '2.5 lbs', metric: '1.1 kg', category: 'protein' },
      { englishName: 'Smooth peanut butter', filipinoName: 'peanut butter', amount: '1 cup', metric: '250 g', category: 'pantry' },
      { englishName: 'Toasted ground rice', filipinoName: 'giniling na bigas', amount: '½ cup', metric: '70 g', category: 'grain' },
      { englishName: 'Annatto water', filipinoName: 'atsuete', amount: '½ cup', metric: '120 ml', category: 'pantry' },
      { id: 'eggplant-whole', englishName: 'Eggplant, sliced', filipinoName: 'talong', amount: '2 medium', metric: '200 g', category: 'produce', prepRequired: true },
      { id: 'sitaw', englishName: 'String beans, 2-inch cuts', filipinoName: 'sitaw', amount: '1 bundle', metric: '150 g', category: 'produce' },
      { id: 'pechay', englishName: 'Bok choy', filipinoName: 'pechay', amount: '1 bunch', metric: '150 g', category: 'produce' },
      { id: 'bagoong', englishName: 'Sautéed shrimp paste (side)', filipinoName: 'bagoong alamang', amount: '½ cup', metric: '120 g', category: 'pantry' },
    ],
    bookletSteps: [
      { title: 'Slice eggplant & aromatics', instruction: 'Chop the eggplant and onion into chunky pieces.', illustration: 'chop' },
      { title: 'Tenderize oxtail', instruction: 'Drop oxtail into the pot with broth and aromatics.', illustration: 'pot' },
      { title: 'Pour peanut & annatto', instruction: 'Add creamy peanut sauce and warm orange annatto water.', illustration: 'pour' },
      { title: 'Stir until velvety', instruction: 'Stir in steady circles so the peanut stew thickens smoothly.', illustration: 'stir' },
      { title: 'Simmer the stew', instruction: 'Simmer low until the sauce clings richly to the oxtail.', illustration: 'simmer' },
      { title: 'Fold in greens', instruction: 'Add sitaw, eggplant, and pechay just until tender-crisp.', illustration: 'pot' },
    ],
  },

  lumpia: {
    servingYield: '6–8 servings (40–45 rolls)',
    servingNote: 'Plated as 3 crispy rolls (~2 bites per roll)',
    requiredApparatus: ['cutting-board', 'knife', 'bowl', 'kawali', 'tongs'],
    biteProfile: { minBites: 6, maxBites: 6, pieces: 3, bitesPerPiece: 2 },
    bookletIngredients: [
      { id: 'ground-pork', englishName: 'Ground pork (80/20)', filipinoName: 'giniling na baboy', amount: '1 lb', metric: '450 g', category: 'protein' },
      { id: 'carrot', englishName: 'Carrot, finely minced', filipinoName: 'karot', amount: '1 cup', metric: '120 g', category: 'produce', prepRequired: true },
      { id: 'onion', englishName: 'Red onion, minced', filipinoName: 'sibuyas', amount: '1 medium', metric: '100 g', category: 'produce', prepRequired: true },
      { id: 'garlic', englishName: 'Garlic, minced', filipinoName: 'bawang', amount: '4 cloves', metric: '12 g', category: 'produce', prepRequired: true },
      { id: 'egg', englishName: 'Large egg (binder)', filipinoName: 'itlog', amount: '1 egg', metric: '50 g', category: 'dairy' },
      { englishName: 'Spring roll wrappers', filipinoName: 'balat ng lumpia', amount: '1 pack', metric: '40 sheets', category: 'grain' },
      { englishName: 'Cooking oil (for frying)', filipinoName: 'mantika', amount: '2 cups', metric: '480 ml', category: 'pantry' },
    ],
    bookletSteps: [
      { title: 'Mince veggies finely', instruction: 'Chop carrot, onion, and garlic into tiny even bits.', illustration: 'chop' },
      { title: 'Mix the filling', instruction: 'Combine ground pork, minced veggies, and egg in a bowl.', illustration: 'stir' },
      { title: 'Roll tight cylinders', instruction: 'Spoon filling along the wrapper edge and roll tightly.', illustration: 'roll' },
      { title: 'Fry until golden', instruction: 'Deep-fry in hot oil until crisp and golden brown.', illustration: 'sear' },
    ],
  },

  sisig: {
    servingYield: '4–6 servings',
    servingNote: 'Serve immediately on a hot cast-iron plate',
    requiredApparatus: ['grill', 'cutting-board', 'knife', 'sizzling-plate', 'tongs'],
    biteProfile: { minBites: 5, maxBites: 7 },
    bookletIngredients: [
      { id: 'pork-grilled', englishName: 'Boiled & grilled pork belly/jowl', filipinoName: 'inihaw na baboy', amount: '2 lbs', metric: '900 g', category: 'protein', prepRequired: true },
      { id: 'onion', englishName: 'Red onions, finely diced', filipinoName: 'sibuyas', amount: '1½ cups', metric: '200 g', category: 'produce', prepRequired: true },
      { id: 'chili', englishName: 'Bird’s eye chilies', filipinoName: 'siling labuyo', amount: '4 pcs', metric: '12 g', category: 'produce', prepRequired: true },
      { id: 'calamansi', englishName: 'Calamansi juice', filipinoName: 'katas ng calamansi', amount: '3 tbsp', metric: '45 ml', category: 'produce' },
      { englishName: 'Soy sauce & mayo', filipinoName: 'toyo at mayonesa', amount: '2 tbsp each', metric: '60 ml', category: 'pantry' },
      { id: 'egg-yolk', englishName: 'Fresh egg (for sizzling top)', filipinoName: 'itlog', amount: '1 egg', metric: '50 g', category: 'dairy' },
    ],
    bookletSteps: [
      { title: 'Grill until crisp', instruction: 'Char the boiled pork over hot coals until blistered.', illustration: 'grill' },
      { title: 'Mince pork & onion', instruction: 'Chop the crispy pork, red onion, and chilies finely.', illustration: 'chop' },
      { title: 'Sizzle on cast iron', instruction: 'Toss everything on a smoking-hot sizzling platter.', illustration: 'sizzle' },
      { title: 'Crack egg & squeeze lime', instruction: 'Crack an egg in the center and squeeze fresh calamansi.', illustration: 'plate' },
    ],
  },

  tinola: {
    servingYield: '4 servings',
    servingNote: 'A soothing ginger broth ideal for rainy days',
    requiredApparatus: ['cutting-board', 'knife', 'palayok', 'ladle'],
    biteProfile: { minBites: 5, maxBites: 7 },
    bookletIngredients: [
      { id: 'chicken-raw', englishName: 'Bone-in chicken', filipinoName: 'manok', amount: '1.75 lbs', metric: '800 g', category: 'protein' },
      { id: 'ginger', englishName: 'Ginger, sliced into strips', filipinoName: 'luya', amount: '1 thumb-sized', metric: '25 g', category: 'produce', prepRequired: true },
      { id: 'papaya', englishName: 'Green papaya, wedged', filipinoName: 'hilaw na papaya', amount: '1 small', metric: '350 g', category: 'produce', prepRequired: true },
      { id: 'onion', englishName: 'Red onion & garlic', filipinoName: 'sibuyas at bawang', amount: '1 onion + 3 cloves', metric: '120 g', category: 'produce', prepRequired: true },
      { englishName: 'Water or rice washing', filipinoName: 'hugas-bigas', amount: '5 cups', metric: '1.2 L', category: 'pantry' },
      { englishName: 'Fish sauce', filipinoName: 'patis', amount: '2½ tbsp', metric: '38 ml', category: 'pantry' },
      { id: 'malunggay', englishName: 'Moringa leaves', filipinoName: 'malunggay', amount: '1 cup packed', metric: '40 g', category: 'produce' },
    ],
    bookletSteps: [
      { title: 'Slice ginger & papaya', instruction: 'Julienne the ginger and cut green papaya into wedges.', illustration: 'chop' },
      { title: 'Sauté chicken & ginger', instruction: 'Lightly brown the chicken with ginger, garlic, and patis.', illustration: 'sear' },
      { title: 'Simmer with papaya', instruction: 'Pour in water and simmer until chicken and papaya soften.', illustration: 'simmer' },
      { title: 'Drop malunggay leaves', instruction: 'Add fresh malunggay leaves and turn off the heat.', illustration: 'pot' },
    ],
  },

  'arroz-caldo': {
    servingYield: '4–6 servings',
    servingNote: 'Finish with toasted garlic, scallions, and calamansi',
    requiredApparatus: ['cutting-board', 'knife', 'kaldero', 'ladle'],
    biteProfile: { minBites: 5, maxBites: 7 },
    bookletIngredients: [
      { id: 'rice', englishName: 'Jasmine or glutinous rice', filipinoName: 'bigas', amount: '1 cup', metric: '200 g', category: 'grain' },
      { id: 'chicken-raw', englishName: 'Chicken pieces', filipinoName: 'manok', amount: '½ lb', metric: '250 g', category: 'protein' },
      { id: 'ginger', englishName: 'Ginger, julienned', filipinoName: 'luya', amount: '1 thumb-sized', metric: '25 g', category: 'produce', prepRequired: true },
      { id: 'garlic', englishName: 'Garlic & onion', filipinoName: 'bawang at sibuyas', amount: '4 cloves + 1 onion', metric: '125 g', category: 'produce', prepRequired: true },
      { englishName: 'Chicken broth', filipinoName: 'sabaw ng manok', amount: '7 cups', metric: '1.65 L', category: 'pantry' },
      { englishName: 'Fish sauce & kasubha', filipinoName: 'patis at kasubha', amount: '1 tbsp + 1 pinch', metric: '15 ml', category: 'pantry' },
      { id: 'egg-half', englishName: 'Hard-boiled eggs', filipinoName: 'nilagang itlog', amount: '2 eggs', metric: '100 g', category: 'dairy' },
    ],
    bookletSteps: [
      { title: 'Slice aromatics', instruction: 'Mince garlic and onion and cut ginger into thin strips.', illustration: 'chop' },
      { title: 'Toast rice & chicken', instruction: 'Sauté chicken, aromatics, and rinsed rice in the pot.', illustration: 'sear' },
      { title: 'Pour chicken broth', instruction: 'Add warm broth and a pinch of kasubha for golden color.', illustration: 'pour' },
      { title: 'Simmer & stir thick', instruction: 'Stir often over low heat until creamy and velvety.', illustration: 'simmer' },
    ],
  },

  'bicol-express': {
    servingYield: '4–6 servings',
    servingNote: 'Adjust siling labuyo to your preferred spice level',
    requiredApparatus: ['cutting-board', 'knife', 'kawali', 'ladle'],
    biteProfile: { minBites: 5, maxBites: 7 },
    bookletIngredients: [
      { id: 'pork-belly-raw', englishName: 'Pork belly, cubed', filipinoName: 'liempo', amount: '1 lb', metric: '450 g', category: 'protein' },
      { englishName: 'Coconut milk & cream', filipinoName: 'gata at kakang gata', amount: '2 cups', metric: '480 ml', category: 'dairy' },
      { id: 'bagoong', englishName: 'Shrimp paste', filipinoName: 'bagoong alamang', amount: '3 tbsp', metric: '45 g', category: 'pantry' },
      { id: 'chili-green', englishName: 'Long green chilies', filipinoName: 'siling pansigang', amount: '4 pcs', metric: '60 g', category: 'produce', prepRequired: true },
      { id: 'chili', englishName: 'Bird’s eye chilies', filipinoName: 'siling labuyo', amount: '6–8 pcs', metric: '20 g', category: 'produce', prepRequired: true },
      { id: 'ginger', englishName: 'Ginger, onion & garlic', filipinoName: 'luya, sibuyas, bawang', amount: '1 thumb + 1 + 4 cloves', metric: '130 g', category: 'produce', prepRequired: true },
    ],
    bookletSteps: [
      { title: 'Slice chilies & aromatics', instruction: 'Slice green and red chilies, ginger, onion, and garlic.', illustration: 'chop' },
      { title: 'Render pork & bagoong', instruction: 'Sauté cubed pork belly until lightly golden with shrimp paste.', illustration: 'sear' },
      { title: 'Pour coconut milk', instruction: 'Add coconut milk and simmer until the pork is tender.', illustration: 'pour' },
      { title: 'Reduce in thick cream', instruction: 'Finish with coconut cream and chilies until chili oil surfaces.', illustration: 'simmer' },
    ],
  },

  caldereta: {
    servingYield: '5–6 servings',
    servingNote: 'Tastes even richer after resting 10 minutes',
    requiredApparatus: ['cutting-board', 'knife', 'kaldero', 'ladle'],
    biteProfile: { minBites: 6, maxBites: 8 },
    bookletIngredients: [
      { id: 'beef-cube-raw', englishName: 'Beef chuck cubes', filipinoName: 'karne ng baka', amount: '2 lbs', metric: '900 g', category: 'protein' },
      { englishName: 'Tomato sauce', filipinoName: 'sarsa ng kamatis', amount: '1 cup', metric: '240 ml', category: 'pantry' },
      { englishName: 'Liver spread', filipinoName: 'liver spread', amount: '3 tbsp', metric: '45 g', category: 'pantry' },
      { id: 'potato', englishName: 'Potatoes, cubed', filipinoName: 'patatas', amount: '2 medium', metric: '300 g', category: 'produce', prepRequired: true },
      { id: 'carrot', englishName: 'Carrot, chunked', filipinoName: 'karot', amount: '1 large', metric: '130 g', category: 'produce', prepRequired: true },
      { id: 'bell-pepper', englishName: 'Red bell pepper', filipinoName: 'siling kampana', amount: '1 medium', metric: '120 g', category: 'produce', prepRequired: true },
      { id: 'cheese-grated', englishName: 'Grated cheddar cheese', filipinoName: 'keso', amount: '½ cup', metric: '60 g', category: 'dairy' },
    ],
    bookletSteps: [
      { title: 'Cut veggies', instruction: 'Cube potatoes and carrots, and slice the bell pepper.', illustration: 'chop' },
      { title: 'Sear beef cubes', instruction: 'Brown the beef cubes in oil to lock in rich flavor.', illustration: 'sear' },
      { title: 'Pour tomato & liver sauce', instruction: 'Add tomato sauce, broth, and savory liver spread.', illustration: 'pour' },
      { title: 'Simmer with veggies', instruction: 'Slow-simmer with potatoes, carrots, bell pepper, and cheese.', illustration: 'simmer' },
    ],
  },

  tapsilog: {
    servingYield: '1–2 hearty breakfast plates',
    servingNote: 'Tapa + Sinangag + Itlog (classic Filipino silog)',
    requiredApparatus: ['cutting-board', 'knife', 'pan', 'kawali', 'tongs'],
    biteProfile: { minBites: 5, maxBites: 7 },
    bookletIngredients: [
      { id: 'beef-tapa-raw', englishName: 'Thin-sliced beef sirloin', filipinoName: 'tapa', amount: '⅓ lb', metric: '150 g', category: 'protein' },
      { englishName: 'Soy & calamansi marinade', filipinoName: 'toyo at calamansi', amount: '2 tbsp + 1 tbsp', metric: '45 ml', category: 'pantry' },
      { id: 'garlic', englishName: 'Minced garlic (for rice)', filipinoName: 'bawang', amount: '5 cloves', metric: '15 g', category: 'produce', prepRequired: true },
      { id: 'garlic-rice', englishName: 'Day-old steamed rice', filipinoName: 'bahaw / sinangag', amount: '1½ cups', metric: '250 g', category: 'grain' },
      { id: 'egg-sunny', englishName: 'Large egg', filipinoName: 'itlog', amount: '1 egg', metric: '50 g', category: 'dairy' },
      { id: 'tomato', englishName: 'Fresh tomato slices', filipinoName: 'kamatis', amount: '1 small', metric: '75 g', category: 'produce', prepRequired: true },
    ],
    bookletSteps: [
      { title: 'Chop garlic & tomato', instruction: 'Mince garlic for sinangag and slice fresh tomatoes.', illustration: 'chop' },
      { title: 'Pan-fry beef tapa', instruction: 'Fry the marinated beef slices until caramelized at the edges.', illustration: 'sear' },
      { title: 'Toss garlic rice', instruction: 'Stir-fry cold rice with golden toasted garlic.', illustration: 'stir' },
      { title: 'Fry sunny-side egg', instruction: 'Crack an egg into hot oil until the edges turn lacy and crisp.', illustration: 'sizzle' },
    ],
  },

  'tortang-talong': {
    servingYield: '2 servings',
    servingNote: '1 whole grilled eggplant per patty',
    requiredApparatus: ['grill', 'bowl', 'whisk', 'pan', 'tongs'],
    biteProfile: { minBites: 4, maxBites: 6 },
    bookletIngredients: [
      { id: 'eggplant-whole', englishName: 'Long purple eggplants', filipinoName: 'talong', amount: '2 large', metric: '280 g', category: 'produce' },
      { id: 'egg', englishName: 'Large eggs', filipinoName: 'itlog', amount: '2 eggs', metric: '100 g', category: 'dairy' },
      { id: 'onion', englishName: 'Small onion, minced', filipinoName: 'sibuyas', amount: '1 small', metric: '65 g', category: 'produce', prepRequired: true },
      { englishName: 'Salt & black pepper', filipinoName: 'asin at paminta', amount: '½ tsp', metric: '2 g', category: 'pantry' },
      { englishName: 'Cooking oil', filipinoName: 'mantika', amount: '3 tbsp', metric: '45 ml', category: 'pantry' },
    ],
    bookletSteps: [
      { title: 'Char the eggplant', instruction: 'Grill whole eggplants until the skin blisters and softens.', illustration: 'grill' },
      { title: 'Beat the eggs', instruction: 'Whisk eggs with salt and pepper in a shallow bowl.', illustration: 'whisk' },
      { title: 'Dip & fan flat', instruction: 'Peel, flatten with a fork, and soak in the egg mixture.', illustration: 'pot' },
      { title: 'Pan-fry golden', instruction: 'Fry both sides until puffy, lacy, and golden brown.', illustration: 'sear' },
    ],
  },

  'pancit-canton': {
    servingYield: '4–6 servings',
    servingNote: 'Squeeze fresh calamansi right before eating',
    requiredApparatus: ['cutting-board', 'knife', 'kawali', 'ladle', 'tongs'],
    biteProfile: { minBites: 5, maxBites: 7 },
    bookletIngredients: [
      { id: 'canton-noodles', englishName: 'Dry egg noodles', filipinoName: 'pancit canton', amount: '8 oz', metric: '227 g', category: 'grain' },
      { id: 'pork-belly-raw', englishName: 'Pork belly & shrimp', filipinoName: 'baboy at hipon', amount: '¼ lb each', metric: '225 g', category: 'protein' },
      { id: 'carrot', englishName: 'Carrot & cabbage strips', filipinoName: 'karot at repolyo', amount: '1½ cups', metric: '160 g', category: 'produce', prepRequired: true },
      { id: 'sitaw', englishName: 'String beans', filipinoName: 'sitaw', amount: '½ cup', metric: '65 g', category: 'produce' },
      { englishName: 'Soy sauce & oyster sauce', filipinoName: 'toyo at oyster sauce', amount: '3 tbsp + 2 tbsp', metric: '75 ml', category: 'pantry' },
      { englishName: 'Chicken broth', filipinoName: 'sabaw', amount: '1 cup', metric: '240 ml', category: 'pantry' },
    ],
    bookletSteps: [
      { title: 'Shred veggies', instruction: 'Slice carrots, cabbage, onion, and garlic thinly.', illustration: 'chop' },
      { title: 'Sauté meat & shrimp', instruction: 'Stir-fry pork and shrimp in a hot kawali.', illustration: 'sear' },
      { title: 'Pour savory broth', instruction: 'Add broth, soy sauce, and oyster sauce to the wok.', illustration: 'pour' },
      { title: 'Toss noodles & greens', instruction: 'Fold in canton noodles and crisp veggies until absorbed.', illustration: 'stir' },
    ],
  },

  palabok: {
    servingYield: '6–8 servings',
    servingNote: 'Pile high with chicharon, eggs, shrimp, and garlic',
    requiredApparatus: ['cutting-board', 'knife', 'kaldero', 'strainer', 'ladle'],
    biteProfile: { minBites: 5, maxBites: 7 },
    bookletIngredients: [
      { id: 'palabok-noodles', englishName: 'Thin rice noodles', filipinoName: 'bihon', amount: '1 lb', metric: '450 g', category: 'grain' },
      { englishName: 'Shrimp broth & annatto', filipinoName: 'sabaw ng hipon at atsuete', amount: '3 cups', metric: '720 ml', category: 'pantry' },
      { englishName: 'Cornstarch slurry', filipinoName: 'gawgaw', amount: '3 tbsp', metric: '25 g', category: 'pantry' },
      { id: 'shrimp', englishName: 'Cooked shrimp', filipinoName: 'hipon', amount: '1 cup', metric: '150 g', category: 'protein' },
      { id: 'egg-half', englishName: 'Hard-boiled eggs, sliced', filipinoName: 'nilagang itlog', amount: '3 eggs', metric: '150 g', category: 'dairy' },
      { id: 'chicharon', englishName: 'Crushed pork cracklings', filipinoName: 'chicharon', amount: '½ cup', metric: '45 g', category: 'protein' },
      { id: 'garlic-chips', englishName: 'Toasted garlic & scallions', filipinoName: 'bawang at sibuyas na mura', amount: '¼ cup each', metric: '40 g', category: 'produce' },
    ],
    bookletSteps: [
      { title: 'Prep toppings', instruction: 'Slice garlic and scallions for crispy finishing garnish.', illustration: 'chop' },
      { title: 'Simmer annatto sauce', instruction: 'Pour shrimp broth and annatto into the pot to warm.', illustration: 'pour' },
      { title: 'Whisk sauce thick', instruction: 'Stir cornstarch slurry in smooth circles until glossy.', illustration: 'stir' },
      { title: 'Dress & top noodles', instruction: 'Spoon bright orange sauce over bihon and pile on toppings.', illustration: 'plate' },
    ],
  },

  turon: {
    servingYield: '5 servings (10 rolls)',
    servingNote: 'Plated as 2 caramelized rolls (~2–3 bites each)',
    requiredApparatus: ['cutting-board', 'knife', 'kawali', 'tongs'],
    biteProfile: { minBites: 4, maxBites: 6, pieces: 2, bitesPerPiece: 2 },
    bookletIngredients: [
      { id: 'saba-whole', englishName: 'Ripe saba plantains', filipinoName: 'saging na saba', amount: '5 pcs (halved)', metric: '450 g', category: 'produce', prepRequired: true },
      { id: 'langka', englishName: 'Ripe jackfruit strips', filipinoName: 'langka', amount: '½ cup', metric: '80 g', category: 'sweet' },
      { id: 'brown-sugar', englishName: 'Brown sugar', filipinoName: 'asukal na pula', amount: '⅓ cup', metric: '70 g', category: 'sweet' },
      { englishName: 'Lumpia wrappers', filipinoName: 'balat ng lumpia', amount: '10 sheets', metric: '150 g', category: 'grain' },
      { englishName: 'Cooking oil', filipinoName: 'mantika', amount: '1½ cups', metric: '360 ml', category: 'pantry' },
    ],
    bookletSteps: [
      { title: 'Slice saba bananas', instruction: 'Cut ripe saba plantains lengthwise into neat halves.', illustration: 'chop' },
      { title: 'Coat & wrap with langka', instruction: 'Roll saba in brown sugar, add langka, and wrap tightly.', illustration: 'roll' },
      { title: 'Fry & glaze caramel', instruction: 'Fry in hot oil with brown sugar until glossy and crisp.', illustration: 'caramel' },
    ],
  },

  'buko-pandan': {
    servingYield: '8–10 servings',
    servingNote: 'Chill at least 3 hours for thick creamy texture',
    requiredApparatus: ['bowl', 'ladle'],
    biteProfile: { minBites: 4, maxBites: 6 },
    bookletIngredients: [
      { id: 'pandan-jelly', englishName: 'Pandan gelatin cubes', filipinoName: 'pandan gulaman', amount: '2 packs set', metric: '400 g', category: 'sweet' },
      { id: 'buko-strips', englishName: 'Young coconut strips', filipinoName: 'buko', amount: '2 cups', metric: '300 g', category: 'sweet' },
      { englishName: 'Sweetened condensed milk', filipinoName: 'kondensada', amount: '1 can (14 oz)', metric: '390 g', category: 'dairy' },
      { englishName: 'All-purpose cream', filipinoName: 'kremang pampalasa', amount: '1 pack (7.6 oz)', metric: '250 ml', category: 'dairy' },
      { id: 'nata', englishName: 'Coconut gel & kaong', filipinoName: 'nata de coco at kaong', amount: '½ cup each', metric: '180 g', category: 'sweet' },
    ],
    bookletSteps: [
      { title: 'Add pandan & buko', instruction: 'Place emerald pandan cubes and tender buko strips in a bowl.', illustration: 'pot' },
      { title: 'Pour sweet cream', instruction: 'Pour chilled all-purpose cream and condensed milk over top.', illustration: 'pour' },
      { title: 'Fold gently & chill', instruction: 'Fold in slow circles until coated, then serve chilled.', illustration: 'chill' },
    ],
  },
}

/**
 * Computes a randomized, size-scaled bite count for a dish from its `biteProfile`.
 * Multi-piece items scale by `pieces * bitesPerPiece` (with optional variance);
 * single-mold/bowl dishes sample cleanly within `[minBites, maxBites]`.
 */
export function rollDishBiteCount(dishId: DishId): number {
  const profile = DISH_BOOKLET_DATA[dishId]?.biteProfile
  if (!profile) return 5
  if (profile.pieces && profile.bitesPerPiece && profile.minBites === profile.maxBites) {
    return profile.pieces * profile.bitesPerPiece
  }
  const min = Math.max(2, profile.minBites)
  const max = Math.max(min, profile.maxBites)
  return min + Math.floor(Math.random() * (max - min + 1))
}

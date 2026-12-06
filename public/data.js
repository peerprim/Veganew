// Veganew data. Amounts are for base_servings and stored in metric (g, ml, tsp, tbsp, piece, clove, pinch).
const CATS = {
  "Grains & starch": ["Rice","Oats","Pasta","Potatoes","Flour","Quinoa","Noodles","Bread","Tortillas"],
  "Legumes & protein": ["Black beans","Kidney beans","Red lentils","Green/brown lentils","Chickpeas","White beans","Tofu","Tempeh","Edamame","Peas"],
  "Veg & fruit": ["Onion","Garlic","Carrots","Cabbage","Kale","Spinach","Beets","Tinned tomatoes","Lemon","Bananas","Apples"],
  "Nuts & seeds": ["Cashews","Walnuts","Sunflower seeds","Tahini","Peanut butter","Almonds","Sesame seeds"],
  "Flavour shelf": ["Salt","Olive oil","Soy sauce","Cumin","Paprika","Curry powder","Chilli","Nutritional yeast"],
  "Baking & sweet": ["Cocoa powder","Maple / agave","Baking powder","Dry yeast"]
};
const CAT_BLURB = {
  "Grains & starch":"A filling, cheap base. Cook it plain and add flavour around it.",
  "Legumes & protein":"Beans, lentils and soy foods carry most of the protein and keep costs low.",
  "Veg & fruit":"Fresh produce for colour, texture and brightness.",
  "Nuts & seeds":"Fat and richness. Great for creamy sauces and snacks.",
  "Flavour shelf":"Small amounts, big effect. Salt, oil and spices make plain food taste finished.",
  "Baking & sweet":"For snacks and desserts."
};
const INFO = {
  "Rice":{what:"A cheap, filling base. Rinse it and measure the water once and you can make it every time."},
  "Chickpeas":{what:"Soft and mild. They go creamy when blended and crunchy when roasted dry."},
  "Red lentils":{what:"Cook fast with no soaking and melt into soups and curries."},
  "Tahini":{what:"Sesame paste. Whisk it with lemon and water for an instant creamy sauce."},
  "Tofu":{what:"Mild and soaks up flavour. Crumble it for scrambles or cube and fry it."},
  "Nutritional yeast":{what:"A cheesy, savoury flavour. Sprinkle it on food or stir into sauces."},
  "Cashews":{what:"Soak then blend for a smooth cream that replaces dairy cream."},
  "Lemon":{what:"Acid. A squeeze at the end wakes up a flat-tasting dish."},
  "Olive oil":{what:"Carries flavour and stops sticking. Use it to start almost every savoury dish."},
  "Salt":{what:"The most important seasoning. Add a little, taste, add more."}
};
// Substitutes: ingredient -> [{name, note}] (only things that exist in the pantry list)
const SUBS = {
  "Tahini":[{name:"Peanut butter",note:"Use the same amount. Slightly sweeter and nuttier."},{name:"Sesame seeds",note:"Blend with a little oil first."}],
  "Peanut butter":[{name:"Tahini",note:"Use the same amount. Add a pinch more salt."},{name:"Almonds",note:"Blend until smooth for almond butter."}],
  "Cashews":[{name:"Sunflower seeds",note:"Soak for 4 hours and blend a bit longer."},{name:"Almonds",note:"Soak, then blend. Slightly less creamy."}],
  "Chickpeas":[{name:"White beans",note:"Same amount. Softer and milder."},{name:"Kidney beans",note:"Same amount. Firmer."}],
  "White beans":[{name:"Chickpeas",note:"Same amount."}],
  "Black beans":[{name:"Kidney beans",note:"Same amount."},{name:"Chickpeas",note:"Same amount."}],
  "Kidney beans":[{name:"Black beans",note:"Same amount."}],
  "Red lentils":[{name:"Green/brown lentils",note:"Cook about 15 minutes longer. They stay more whole."}],
  "Green/brown lentils":[{name:"Red lentils",note:"Cook about 15 minutes less. They go soft."}],
  "Tofu":[{name:"Tempeh",note:"Same amount. Nuttier and firmer."},{name:"Chickpeas",note:"Mash them roughly for a scramble."}],
  "Tempeh":[{name:"Tofu",note:"Same amount. Milder."}],
  "Rice":[{name:"Quinoa",note:"Same amount, a little less water."}],
  "Quinoa":[{name:"Rice",note:"Same amount, a little more water."}],
  "Pasta":[{name:"Noodles",note:"Same amount."}],
  "Noodles":[{name:"Pasta",note:"Same amount."}],
  "Spinach":[{name:"Kale",note:"Chop small and cook a few minutes longer."}],
  "Kale":[{name:"Spinach",note:"Cooks much faster."}],
  "Cabbage":[{name:"Kale",note:"Slice thin."}],
  "Soy sauce":[{name:"Salt",note:"Use a pinch of salt and a splash of water."}],
  "Nutritional yeast":[{name:"Cashews",note:"Blend a few for a creamy savoury note."}],
  "Cumin":[{name:"Paprika",note:"Warm and earthy. Use the same amount."},{name:"Curry powder",note:"Use half as much."}],
  "Paprika":[{name:"Cumin",note:"Use the same amount."},{name:"Chilli",note:"Use a third as much. It is hotter."}],
  "Maple / agave":[{name:"Bananas",note:"Mash a ripe banana for sweetness."}],
  "Bananas":[{name:"Apples",note:"Grate for sweetness. Less creamy."}],
  "Onion":[{name:"Garlic",note:"Use more cloves. Stronger flavour."}],
  "Garlic":[{name:"Onion",note:"Use a little extra onion."}]
};
// Skills: short, learned by cooking
const SKILLS = {
  "loosen":{name:"Loosen with water",what:"Thick sauces get smooth when you whisk in water a spoon at a time."},
  "salt-acid":{name:"Salt & acid balance",what:"If it tastes flat, add salt. If it tastes heavy, add lemon. Taste after each."},
  "dry-crisp":{name:"Dry for crisp",what:"Wet food steams. Pat it dry first and it browns and crisps."},
  "roast-hot":{name:"Roast hot",what:"A hot oven (220 C / 425 F) browns food fast and builds flavour."},
  "soak-blend":{name:"Soak and blend",what:"Soaked nuts blend into a smooth, creamy base."},
  "bloom":{name:"Bloom spices",what:"Fry spices in oil for 30 seconds to bring out their flavour."},
  "base":{name:"Build a flavour base",what:"Cook onion and garlic slowly in oil first. It makes everything taste cooked with care."},
  "simmer":{name:"Gentle simmer",what:"Small bubbles, not a hard boil. Stops food breaking up or burning."},
  "rice":{name:"Cook rice by absorption",what:"Rinse, add water, bring to a boil, lid on, low heat, do not peek."}
};
// Recipes. track: Base, Sauces, Mains, Protein, Snacks, Dessert, Smoothies
const RECIPES = [
 {id:"plain-rice",name:"Plain rice",track:"Base",time:25,base:2,emoji:"🍚",
  ing:[["Rice",150,"g"],["Salt",0.5,"tsp"]],water:"300 ml water",
  steps:[["Rinse the rice in a sieve until the water runs mostly clear.",null],["Add rice, water and salt to a pot. Bring to a boil.",null],["Turn the heat to low, put the lid on and cook 12 minutes. Do not lift the lid.",["rice"]],["Turn off the heat. Leave covered for 5 minutes, then fluff with a fork.",null]]},
 {id:"crispy-chickpeas",name:"Crispy chickpeas",track:"Snacks",time:30,base:2,emoji:"🫘",
  ing:[["Chickpeas",240,"g"],["Olive oil",1,"tbsp"],["Paprika",1,"tsp"],["Salt",0.5,"tsp"]],
  steps:[["Heat the oven to 220 C / 425 F.",["roast-hot"]],["Drain and rinse the chickpeas. Pat them completely dry with a towel.",["dry-crisp"]],["Toss with oil, paprika and salt on a tray in one layer.",null],["Roast 25 minutes, shaking the tray halfway, until crunchy. They crisp more as they cool.",null]]},
 {id:"tahini-lemon",name:"Tahini-lemon sauce",track:"Sauces",time:5,base:2,emoji:"🥣",
  ing:[["Tahini",3,"tbsp"],["Lemon",0.5,"piece"],["Garlic",1,"clove"],["Salt",0.25,"tsp"]],water:"about 3 tbsp water",
  steps:[["Crush the garlic. Spoon the tahini into a bowl and add lemon juice, garlic and salt.",null],["Whisk. It will go thick and clumpy. That is normal.",null],["Add water a spoonful at a time, whisking, until it flows off the spoon.",["loosen"]],["Taste. More lemon? More salt?",["salt-acid"]]]},
 {id:"peanut-sauce",name:"Peanut sauce",track:"Sauces",time:5,base:2,emoji:"🥜",
  ing:[["Peanut butter",3,"tbsp"],["Soy sauce",1,"tbsp"],["Lemon",0.5,"piece"],["Garlic",1,"clove"]],water:"about 3 tbsp warm water",
  steps:[["Stir peanut butter, soy sauce, lemon juice and crushed garlic together.",null],["Add warm water a spoonful at a time until pourable.",["loosen"]],["Taste and adjust with more lemon or soy sauce.",["salt-acid"]]]},
 {id:"cashew-cream",name:"Cashew cream",track:"Sauces",time:10,base:2,emoji:"🤍",
  ing:[["Cashews",100,"g"],["Lemon",0.5,"piece"],["Salt",0.25,"tsp"]],water:"about 120 ml water",
  steps:[["Cover the cashews with boiling water and leave 15 minutes (or soak in cold water for 4 hours).",["soak-blend"]],["Drain, then blend with the fresh water, lemon juice and salt until completely smooth.",["soak-blend"]],["Add more water for a thinner cream. Taste.",["loosen","salt-acid"]]]},
 {id:"tomato-sauce",name:"Simple tomato sauce",track:"Sauces",time:20,base:2,emoji:"🍅",
  ing:[["Tinned tomatoes",400,"g"],["Garlic",2,"clove"],["Olive oil",2,"tbsp"],["Salt",0.5,"tsp"]],
  steps:[["Warm the oil on low heat. Add sliced garlic and cook 1 minute without browning.",["base"]],["Add the tomatoes and salt. Break them up with a spoon.",null],["Simmer 15 minutes, stirring now and then, until thicker.",["simmer"]],["Taste. A pinch more salt usually helps.",["salt-acid"]]]},
 {id:"hummus",name:"Hummus",track:"Snacks",time:10,base:4,emoji:"🧆",
  ing:[["Chickpeas",240,"g"],["Tahini",3,"tbsp"],["Lemon",1,"piece"],["Garlic",1,"clove"],["Olive oil",2,"tbsp"],["Salt",0.5,"tsp"]],water:"about 3 tbsp water",
  steps:[["Drain the chickpeas. Add everything except the water to a blender.",null],["Blend, adding water a spoonful at a time, until very smooth. Scrape the sides.",["loosen"]],["Taste. More lemon, more salt?",["salt-acid"]]]},
 {id:"red-lentil-soup",name:"Red lentil soup",track:"Mains",time:35,base:2,emoji:"🍲",
  ing:[["Red lentils",150,"g"],["Onion",1,"piece"],["Garlic",2,"clove"],["Carrots",2,"piece"],["Cumin",1,"tsp"],["Olive oil",1,"tbsp"],["Salt",1,"tsp"],["Lemon",0.5,"piece"]],water:"800 ml water",
  steps:[["Dice the onion and carrots. Cook in the oil over medium heat for 8 minutes, stirring.",["base"]],["Add garlic and cumin. Stir for 30 seconds.",["bloom"]],["Add rinsed lentils, water and salt. Bring to a boil, then lower to a gentle simmer for 20 minutes.",["simmer"]],["Blend a little or mash with a spoon if you like it thicker. Finish with lemon juice.",["salt-acid"]]]},
 {id:"rice-beans-bowl",name:"Rice and beans bowl",track:"Mains",time:25,base:2,emoji:"🥗",
  ing:[["Rice",150,"g"],["Black beans",240,"g"],["Onion",1,"piece"],["Cumin",1,"tsp"],["Paprika",1,"tsp"],["Olive oil",1,"tbsp"],["Salt",1,"tsp"]],water:"300 ml water for the rice",
  steps:[["Cook the rice (rinse, boil with the water, lid on low for 12 minutes).",["rice"]],["Dice the onion. Cook in the oil until soft, about 6 minutes.",["base"]],["Add cumin and paprika for 30 seconds, then the drained beans and a splash of water. Simmer 8 minutes.",["bloom","simmer"]],["Salt to taste. Serve over the rice.",["salt-acid"]]]},
 {id:"cabbage-stirfry",name:"Peanut cabbage stir-fry",track:"Mains",time:15,base:2,emoji:"🥬",
  ing:[["Cabbage",300,"g"],["Peanut butter",2,"tbsp"],["Soy sauce",1.5,"tbsp"],["Garlic",2,"clove"],["Olive oil",1,"tbsp"]],water:"2 tbsp water",
  steps:[["Slice the cabbage thinly. Mix peanut butter, soy sauce and water into a sauce.",["loosen"]],["Heat the oil in a big pan on high. Add cabbage and cook 5 minutes, tossing, until browned at the edges.",null],["Add garlic for 30 seconds, then the sauce. Toss 1 minute.",null],["Taste. Add lemon or salt if needed.",["salt-acid"]]]},
 {id:"tomato-pasta",name:"Tomato pasta",track:"Mains",time:25,base:2,emoji:"🍝",
  ing:[["Pasta",200,"g"],["Tinned tomatoes",400,"g"],["Garlic",2,"clove"],["Olive oil",2,"tbsp"],["Salt",1,"tsp"]],water:"salted water for the pasta",
  steps:[["Start the sauce: warm oil, add sliced garlic for 1 minute.",["base"]],["Add tomatoes and half the salt. Simmer 15 minutes.",["simmer"]],["Cook the pasta in well-salted boiling water until just tender. Save a cup of the water.",null],["Toss pasta with the sauce. Loosen with pasta water if it is thick.",["loosen"]]]},
 {id:"tofu-scramble",name:"Tofu scramble",track:"Protein",time:15,base:2,emoji:"🍳",
  ing:[["Tofu",200,"g"],["Onion",1,"piece"],["Nutritional yeast",2,"tbsp"],["Paprika",1,"tsp"],["Olive oil",1,"tbsp"],["Salt",0.5,"tsp"]],
  steps:[["Dice the onion and cook in the oil until soft, 5 minutes.",["base"]],["Crumble the tofu into the pan with your hands. Cook 5 minutes until the water cooks off.",["dry-crisp"]],["Add nutritional yeast, paprika and salt. Stir 2 minutes.",["bloom"]],["Taste and adjust the salt.",["salt-acid"]]]},
 {id:"chickpea-curry",name:"Spinach chickpea curry",track:"Protein",time:30,base:2,emoji:"🍛",
  ing:[["Chickpeas",240,"g"],["Spinach",150,"g"],["Onion",1,"piece"],["Garlic",2,"clove"],["Curry powder",2,"tsp"],["Tinned tomatoes",400,"g"],["Olive oil",1,"tbsp"],["Salt",0.75,"tsp"]],
  steps:[["Cook diced onion in the oil for 6 minutes. Add garlic.",["base"]],["Add curry powder and stir 30 seconds.",["bloom"]],["Add tomatoes, drained chickpeas and salt. Simmer 15 minutes.",["simmer"]],["Stir in the spinach until it wilts. Finish with a squeeze of lemon if you have one.",["salt-acid"]]]},
 {id:"oat-bites",name:"Chocolate peanut bites",track:"Dessert",time:15,base:6,emoji:"🍫",
  ing:[["Oats",100,"g"],["Peanut butter",4,"tbsp"],["Maple / agave",3,"tbsp"],["Cocoa powder",2,"tbsp"],["Salt",0.25,"tsp"]],
  steps:[["Mix everything in a bowl until it holds together when squeezed.",null],["If crumbly, add a teaspoon of water. If sticky, add a spoonful of oats.",["loosen"]],["Roll into 12 balls. Chill 30 minutes.",null]]},
 {id:"banana-smoothie",name:"Banana oat smoothie",track:"Smoothies",time:5,base:1,emoji:"🥤",
  ing:[["Bananas",2,"piece"],["Oats",40,"g"],["Peanut butter",1,"tbsp"]],water:"about 300 ml cold water",
  steps:[["Add everything to a blender.",null],["Blend 1 minute until smooth. Add water for a thinner drink.",["loosen"]],["Taste. A pinch of salt makes it taste sweeter.",["salt-acid"]]]}
];
// Quick combos for Create: [base, main/protein, sauce]
const COMBOS = [
  ["plain-rice","crispy-chickpeas","tahini-lemon"],
  ["plain-rice","cabbage-stirfry","peanut-sauce"],
  ["tomato-pasta"],
  ["plain-rice","tofu-scramble","peanut-sauce"]
];

// Ingredient icons for the pantry tiles
const EMOJI = {"Dry yeast":"🫧","Rice":"🍚","Oats":"🌾","Pasta":"🍝","Potatoes":"🥔","Flour":"🌾","Quinoa":"🌱","Noodles":"🍜","Bread":"🍞","Tortillas":"🫓",
"Black beans":"🫘","Kidney beans":"🫘","Red lentils":"🟠","Green/brown lentils":"🟤","Chickpeas":"🧆","White beans":"🫘","Tofu":"⬜","Tempeh":"🟫","Edamame":"🫛","Peas":"🟢",
"Onion":"🧅","Garlic":"🧄","Carrots":"🥕","Cabbage":"🥬","Kale":"🥬","Spinach":"🍃","Beets":"🟣","Tinned tomatoes":"🥫","Lemon":"🍋","Bananas":"🍌","Apples":"🍎",
"Cashews":"🥜","Walnuts":"🌰","Sunflower seeds":"🌻","Tahini":"🥣","Peanut butter":"🥜","Almonds":"🌰","Sesame seeds":"⚪",
"Salt":"🧂","Olive oil":"🫒","Soy sauce":"🍶","Cumin":"🟤","Paprika":"🌶️","Curry powder":"🟡","Chilli":"🌶️","Nutritional yeast":"🧀",
"Cocoa powder":"🍫","Maple / agave":"🍯","Baking powder":"🧁"};
const CAT_SHORT = {"Grains & starch":"Grains","Legumes & protein":"Protein","Veg & fruit":"Veg & fruit","Nuts & seeds":"Nuts & seeds","Flavour shelf":"Flavour","Baking & sweet":"Sweet"};
// Photos (AI-generated food photography). Local file where available, hosted otherwise.
const P = "https://ai-thumbnails.s3.amazonaws.com/editor/e4130d80-cad4-4658-aeea-3d2818dd3c9d/";
const PHOTOS = {
 "plain-rice":P+"7a10227c-af8c-4216-887e-a5571585cc97.jpeg",
 "crispy-chickpeas":P+"5aec230c-44a1-4201-aa1b-3693afcda4da.jpeg",
 "tahini-lemon":P+"79d61402-909d-4c9e-9fb8-028a3c51687a.jpeg",
 "peanut-sauce":"/img/peanut-sauce.jpg",
 "cashew-cream":P+"b396f5d7-a5b9-44ad-a832-d38a5a043112.jpeg",
 "tomato-sauce":P+"a1f6c2e1-7428-41f0-80e2-698c056dcce8.jpeg",
 "hummus":P+"3eb71d9c-6703-49bf-a9dd-451609c2e630.jpeg",
 "red-lentil-soup":P+"57f28dae-6349-45e5-bf35-eff77d3de243.jpeg",
 "rice-beans-bowl":P+"94896ae5-7f07-4445-833a-d65adec8d28e.jpeg",
 "cabbage-stirfry":P+"e02b348e-a638-4746-9386-44268ea70637.jpeg",
 "tomato-pasta":P+"b33094bf-df5d-4862-a9af-fea18857119e.jpeg",
 "tofu-scramble":P+"34cfe272-a564-486c-a586-f30983e253c1.jpeg",
 "chickpea-curry":P+"5440a7c5-bf96-4e2e-b1a9-403231f82d3a.jpeg",
 "oat-bites":P+"b418f6e6-9b01-499f-864f-4383106eb6c6.jpeg",
 "banana-smoothie":P+"51f258e3-48c8-4689-a020-5632a03c46f5.jpeg"
};
// ---- Trending: quick, hack-style snacks and desserts ----
RECIPES.push(
{id:"smashed-potatoes",name:"Crispy smashed potatoes",track:"Snacks",time:40,base:2,emoji:"🥔",hot:1,
 ing:[["Potatoes",500,"g"],["Olive oil",3,"tbsp"],["Salt",0.5,"tsp"],["Paprika",1,"tsp"],["Garlic",2,"clove"]],
 steps:[["Boil whole small potatoes in salted water for 20 minutes until a knife slides in easily.",["simmer"]],["Drain and let them steam dry for 3 minutes. Dry potatoes get crispy.",["dry-crisp"]],["Put them on a tray, squash each one flat with a glass or a fork.",null],["Drizzle with oil, add salt, paprika and chopped garlic. Roast at 220°C for 25 minutes, flipping once.",["roast-hot"]]]},
{id:"banana-nice-cream",name:"Chocolate banana ice cream",track:"Dessert",time:5,base:2,emoji:"🍨",hot:1,
 ing:[["Bananas",3,"piece"],["Cocoa powder",1,"tbsp"],["Peanut butter",1,"tbsp"]],
 steps:[["Hack: peel and slice ripe bananas, then freeze them overnight.",null],["Blend the frozen slices with cocoa and peanut butter. Scrape down the sides until it turns creamy like soft serve.",["soak-blend"]],["Eat right away, or freeze 30 minutes for scoopable ice cream.",null]]},
{id:"tofu-feta",name:"Tofu feta",track:"Sauces",time:10,base:4,emoji:"🧀",hot:1,
 ing:[["Tofu",200,"g"],["Lemon",0.5,"piece"],["Olive oil",2,"tbsp"],["Nutritional yeast",1,"tbsp"],["Salt",0.5,"tsp"]],
 steps:[["Crumble the tofu into cubes or chunks with your hands.",null],["Mix with lemon juice, olive oil, nutritional yeast and salt.",["salt-acid"]],["Rest 30 minutes in the fridge. It gets tangier and tastes like feta on salads, toast and pasta.",null]]},
{id:"tortilla-chips",name:"Crispy tortilla chips",track:"Snacks",time:15,base:2,emoji:"🌮",hot:1,
 ing:[["Tortillas",4,"piece"],["Olive oil",1,"tbsp"],["Salt",0.25,"tsp"],["Paprika",0.5,"tsp"]],
 steps:[["Brush tortillas lightly with oil and cut each into 8 triangles.",null],["Spread on a tray in one layer. Sprinkle with salt and paprika.",null],["Bake at 200°C for 8 to 10 minutes until golden. They crisp more as they cool.",["dry-crisp","roast-hot"]]]},
{id:"chickpea-smash",name:"Smashed chickpea sandwich",track:"Mains",time:10,base:2,emoji:"🥪",hot:1,
 ing:[["Chickpeas",240,"g"],["Tahini",2,"tbsp"],["Lemon",0.5,"piece"],["Onion",0.25,"piece"],["Salt",0.25,"tsp"],["Bread",4,"piece"]],
 steps:[["Mash the chickpeas with a fork. Leave some chunks.",null],["Stir in tahini, lemon juice, finely chopped onion and salt.",["salt-acid","loosen"]],["Pile onto bread. Tastes like a tuna sandwich, no fish needed.",null]]},
{id:"pb-banana-toast",name:"Peanut butter banana toast",track:"Snacks",time:5,base:1,emoji:"🍞",hot:1,
 ing:[["Bread",2,"piece"],["Peanut butter",2,"tbsp"],["Bananas",1,"piece"],["Maple / agave",1,"tsp"]],
 steps:[["Toast the bread until crisp.",["dry-crisp"]],["Spread peanut butter while the toast is still warm.",null],["Top with banana slices, a drizzle of maple and a pinch of salt.",["salt-acid"]]]},
{id:"veggie-cheese-sauce",name:"Potato carrot cheese sauce",track:"Sauces",time:25,base:4,emoji:"🧡",hot:1,
 ing:[["Potatoes",200,"g"],["Carrots",100,"g"],["Nutritional yeast",3,"tbsp"],["Olive oil",2,"tbsp"],["Garlic",1,"clove"],["Lemon",0.5,"piece"],["Salt",0.5,"tsp"]],
 water:"about 120 ml of the cooking water",
 steps:[["Peel and chop the potatoes and carrots small. Boil 15 minutes until very soft.",["simmer"]],["Blend with a little of the cooking water, plus nutritional yeast, oil, garlic, lemon and salt.",["soak-blend","loosen"]],["Add more cooking water until it pours like cheese sauce. Great on pasta, nachos and potatoes.",["salt-acid"]]]},
{id:"baked-oats",name:"Chocolate baked oats",track:"Dessert",time:25,base:1,emoji:"🥣",hot:1,
 ing:[["Oats",60,"g"],["Bananas",1,"piece"],["Cocoa powder",1,"tbsp"],["Baking powder",0.5,"tsp"],["Maple / agave",1,"tbsp"],["Salt",0.1,"tsp"]],
 water:"about 80 ml water",
 steps:[["Blend everything until smooth. The batter should be thick but pourable.",["soak-blend","loosen"]],["Pour into a small oven dish.",null],["Bake at 180°C for 20 minutes. Eat warm, like a gooey brownie cake.",["roast-hot"]]]},
{id:"mug-brownie",name:"2-minute mug brownie",track:"Dessert",time:5,base:1,emoji:"☕",hot:1,
 ing:[["Flour",4,"tbsp"],["Cocoa powder",2,"tbsp"],["Maple / agave",2,"tbsp"],["Olive oil",1,"tbsp"],["Baking powder",0.25,"tsp"],["Salt",0.1,"tsp"]],
 water:"3 tbsp water",
 steps:[["Stir everything together in a big mug until no dry flour is left.",["loosen"]],["Microwave 60 to 90 seconds. It should be set on top and gooey inside.",null],["Let it sit 1 minute. Top with a spoon of peanut butter if you like.",null]]},
{id:"crispy-tofu-bites",name:"Crispy tofu bites",track:"Protein",time:30,base:2,emoji:"🍢",hot:1,
 ing:[["Tofu",300,"g"],["Soy sauce",2,"tbsp"],["Flour",2,"tbsp"],["Paprika",1,"tsp"],["Olive oil",1,"tbsp"]],
 steps:[["Hack: squeeze the tofu in a clean towel for 5 minutes. Less water means crispier bites.",["dry-crisp"]],["Tear it into bite-size pieces. Toss with soy sauce, then flour and paprika.",null],["Bake at 220°C with the oil for 25 minutes, turning once, until golden and crunchy.",["roast-hot"]]]},
{id:"peanut-noodles",name:"5-minute peanut noodles",track:"Mains",time:10,base:2,emoji:"🍜",hot:1,
 ing:[["Noodles",200,"g"],["Peanut butter",3,"tbsp"],["Soy sauce",2,"tbsp"],["Lemon",0.5,"piece"],["Garlic",1,"clove"],["Chilli",0.5,"tsp"]],
 water:"about 4 tbsp hot noodle water",
 steps:[["Cook the noodles as the pack says. Save a cup of the cooking water.",null],["In a bowl, stir peanut butter, soy sauce, lemon juice, grated garlic and chilli.",["salt-acid"]],["Add hot noodle water a spoon at a time until saucy, then toss in the noodles.",["loosen"]]]},
{id:"apple-nachos",name:"Apple nachos",track:"Snacks",time:5,base:2,emoji:"🍎",hot:1,
 ing:[["Apples",2,"piece"],["Peanut butter",2,"tbsp"],["Cocoa powder",1,"tsp"],["Walnuts",20,"g"],["Maple / agave",1,"tsp"]],
 steps:[["Slice the apples thin and spread on a plate.",null],["Warm the peanut butter 10 seconds so it drizzles, then stir in maple and cocoa.",["loosen"]],["Drizzle over the apples and sprinkle with chopped walnuts.",null]]}
);


// ---- One-pot and soups ----
RECIPES.push(
{"id": "creamy-tomato-soup", "name": "Creamy tomato soup", "track": "One-pot", "time": 25, "base": 3, "emoji": "🍅", "ing": [["Tinned tomatoes", 400, "g"], ["White beans", 200, "g"], ["Onion", 1, "piece"], ["Garlic", 2, "clove"], ["Olive oil", 1, "tbsp"], ["Paprika", 1, "tsp"], ["Salt", 0.75, "tsp"]], "steps": [["Soften chopped onion in the oil for 5 minutes. Add garlic and paprika for 30 seconds.", ["base", "bloom"]], ["Add tomatoes, beans and water. Simmer 15 minutes.", ["simmer"]], ["Blend until smooth. The beans make it creamy without cream. Season with salt.", ["soak-blend", "salt-acid"]]], "water": "about 400 ml water", "hot": 1},
{"id": "potato-kale-soup", "name": "Potato kale soup", "track": "One-pot", "time": 30, "base": 3, "emoji": "🥬", "ing": [["Potatoes", 400, "g"], ["Kale", 100, "g"], ["Onion", 1, "piece"], ["Garlic", 2, "clove"], ["Olive oil", 1, "tbsp"], ["Nutritional yeast", 2, "tbsp"], ["Salt", 0.75, "tsp"]], "steps": [["Soften onion and garlic in oil.", ["base"]], ["Add diced potatoes and water. Simmer 15 minutes until soft.", ["simmer"]], ["Mash a few potatoes against the pot to thicken. Stir in chopped kale and nutritional yeast, cook 3 minutes.", null]], "water": "about 800 ml water"},
{"id": "carrot-curry-soup", "name": "Carrot curry soup", "track": "One-pot", "time": 30, "base": 3, "emoji": "🥕", "ing": [["Carrots", 500, "g"], ["Onion", 1, "piece"], ["Garlic", 2, "clove"], ["Curry powder", 2, "tsp"], ["Olive oil", 1, "tbsp"], ["Lemon", 0.5, "piece"], ["Salt", 0.75, "tsp"]], "steps": [["Soften onion in oil. Add curry powder and garlic for 30 seconds until fragrant.", ["base", "bloom"]], ["Add chopped carrots and water. Simmer 20 minutes until very soft.", ["simmer"]], ["Blend smooth. Finish with lemon juice and salt.", ["soak-blend", "salt-acid"]]], "water": "about 700 ml water", "hot": 1},
{"id": "black-bean-soup", "name": "Smoky black bean soup", "track": "One-pot", "time": 30, "base": 3, "emoji": "🫘", "ing": [["Black beans", 400, "g"], ["Tinned tomatoes", 200, "g"], ["Onion", 1, "piece"], ["Garlic", 2, "clove"], ["Cumin", 1, "tsp"], ["Paprika", 1, "tsp"], ["Lemon", 0.5, "piece"], ["Salt", 0.75, "tsp"]], "steps": [["Soften onion, then add garlic, cumin and paprika for 30 seconds.", ["base", "bloom"]], ["Add beans, tomatoes and water. Simmer 20 minutes.", ["simmer"]], ["Blend half the soup for a creamy, chunky texture. Add lemon and salt.", ["soak-blend", "salt-acid"]]], "water": "about 500 ml water"},
{"id": "minestrone", "name": "Easy minestrone", "track": "One-pot", "time": 35, "base": 4, "emoji": "🍲", "ing": [["Pasta", 100, "g"], ["White beans", 200, "g"], ["Carrots", 150, "g"], ["Onion", 1, "piece"], ["Garlic", 2, "clove"], ["Tinned tomatoes", 400, "g"], ["Kale", 60, "g"], ["Olive oil", 1, "tbsp"], ["Salt", 1, "tsp"]], "steps": [["Soften onion and carrot in oil. Add garlic.", ["base"]], ["Add tomatoes, beans and water. Simmer 15 minutes.", ["simmer"]], ["Add pasta and cook until tender, about 10 minutes. Stir in kale for the last 2 minutes.", null]], "water": "about 800 ml water"},
{"id": "one-pot-chili", "name": "One-pot bean chili", "track": "One-pot", "time": 35, "base": 4, "emoji": "🌶️", "ing": [["Kidney beans", 240, "g"], ["Black beans", 240, "g"], ["Tinned tomatoes", 400, "g"], ["Onion", 1, "piece"], ["Garlic", 3, "clove"], ["Cumin", 1.5, "tsp"], ["Paprika", 1.5, "tsp"], ["Chilli", 0.5, "tsp"], ["Salt", 1, "tsp"]], "steps": [["Soften onion in a big pot. Add garlic and all the spices for 30 seconds.", ["base", "bloom"]], ["Add tomatoes and beans. Simmer 25 minutes, stirring now and then.", ["simmer"]], ["Mash a few beans to thicken. Salt to taste. Great over rice.", ["salt-acid"]]], "water": "about 150 ml water", "hot": 1},
{"id": "one-pot-pasta", "name": "One-pot creamy tomato pasta", "track": "One-pot", "time": 20, "base": 3, "emoji": "🍝", "ing": [["Pasta", 250, "g"], ["Tinned tomatoes", 400, "g"], ["Onion", 0.5, "piece"], ["Garlic", 3, "clove"], ["Nutritional yeast", 2, "tbsp"], ["Olive oil", 1, "tbsp"], ["Spinach", 60, "g"], ["Salt", 1, "tsp"]], "steps": [["Hack: put the dry pasta, tomatoes, chopped onion, garlic, oil and water in one pot.", null], ["Boil, then simmer 10 to 12 minutes, stirring often. The pasta water becomes the sauce.", ["simmer"]], ["Stir in nutritional yeast and spinach until wilted. Season.", ["salt-acid"]]], "water": "about 500 ml water", "hot": 1},
{"id": "chickpea-tomato-rice", "name": "Chickpea tomato rice", "track": "One-pot", "time": 30, "base": 3, "emoji": "🍛", "ing": [["Rice", 200, "g"], ["Chickpeas", 240, "g"], ["Tinned tomatoes", 200, "g"], ["Onion", 1, "piece"], ["Garlic", 2, "clove"], ["Cumin", 1, "tsp"], ["Paprika", 1, "tsp"], ["Olive oil", 1, "tbsp"], ["Salt", 1, "tsp"]], "steps": [["Soften onion in oil. Add garlic, cumin and paprika for 30 seconds.", ["base", "bloom"]], ["Add rice, chickpeas, tomatoes and water. Bring to a boil.", null], ["Cover and cook on low 15 minutes. Do not lift the lid. Rest 5 minutes, then fluff.", ["rice"]]], "water": "about 400 ml water"},
{"id": "spinach-dal", "name": "Spinach dal", "track": "One-pot", "time": 25, "base": 3, "emoji": "🍲", "ing": [["Red lentils", 200, "g"], ["Spinach", 100, "g"], ["Onion", 1, "piece"], ["Garlic", 3, "clove"], ["Curry powder", 2, "tsp"], ["Lemon", 0.5, "piece"], ["Salt", 0.75, "tsp"]], "steps": [["Soften onion in a splash of water or oil. Add garlic and curry powder.", ["base", "bloom"]], ["Add rinsed red lentils and water. Simmer 15 minutes until they fall apart.", ["simmer"]], ["Stir in spinach, lemon juice and salt. Serve with rice or bread.", ["salt-acid"]]], "water": "about 700 ml water"},
{"id": "lentil-bolognese", "name": "Lentil bolognese", "track": "One-pot", "time": 35, "base": 4, "emoji": "🍝", "ing": [["Green/brown lentils", 200, "g"], ["Pasta", 250, "g"], ["Tinned tomatoes", 400, "g"], ["Onion", 1, "piece"], ["Carrots", 1, "piece"], ["Garlic", 2, "clove"], ["Olive oil", 1, "tbsp"], ["Salt", 1, "tsp"]], "steps": [["Soften finely chopped onion and carrot in oil for 7 minutes, then add garlic.", ["base"]], ["Add lentils, tomatoes and water. Simmer 25 minutes until thick.", ["simmer"]], ["Boil the pasta in another pot, then toss with the sauce. Salt well.", ["salt-acid"]]], "water": "about 400 ml water"},
{"id": "peanut-stew", "name": "Peanut chickpea stew", "track": "One-pot", "time": 30, "base": 3, "emoji": "🥜", "ing": [["Chickpeas", 240, "g"], ["Potatoes", 300, "g"], ["Tinned tomatoes", 200, "g"], ["Peanut butter", 3, "tbsp"], ["Onion", 1, "piece"], ["Garlic", 2, "clove"], ["Kale", 60, "g"], ["Chilli", 0.5, "tsp"], ["Salt", 0.75, "tsp"]], "steps": [["Soften onion, garlic and chilli.", ["base", "bloom"]], ["Add potatoes, chickpeas, tomatoes and water. Simmer 15 minutes.", ["simmer"]], ["Stir in peanut butter until melted, add kale for 3 minutes. Salt to taste.", ["loosen", "salt-acid"]]], "water": "about 400 ml water", "hot": 1},
{"id": "noodle-soup", "name": "10-minute noodle soup", "track": "One-pot", "time": 10, "base": 2, "emoji": "🍜", "ing": [["Noodles", 150, "g"], ["Soy sauce", 2, "tbsp"], ["Garlic", 1, "clove"], ["Cabbage", 100, "g"], ["Tofu", 150, "g"], ["Carrots", 1, "piece"], ["Chilli", 0.25, "tsp"]], "steps": [["Simmer water with soy sauce, garlic and chilli for 3 minutes. This is the broth.", ["simmer"]], ["Add sliced carrot, cabbage, cubed tofu and noodles. Cook 4 to 5 minutes.", null], ["Taste the broth. Add more soy sauce if it needs salt.", ["salt-acid"]]], "water": "about 700 ml water"}
);


// ---- Bake ----
RECIPES.push(
{"id": "quick-naan", "name": "Quick garlic naan", "track": "Bake", "time": 20, "base": 4, "emoji": "🫓", "ing": [["Flour", 300, "g"], ["Baking powder", 1, "tsp"], ["Olive oil", 2, "tbsp"], ["Garlic", 2, "clove"], ["Salt", 0.5, "tsp"]], "steps": [["Mix flour, baking powder and salt. Add oil and water and knead 2 minutes into a soft dough. No yeast, so no waiting.", ["loosen"]], ["Rest 10 minutes. Divide into 4 and roll each out thin.", null], ["Cook in a very hot dry pan 1 to 2 minutes per side until puffed and charred in spots. Brush with garlic and oil.", ["dry-crisp"]]], "water": "about 150 ml warm water", "hot": 1},
{"id": "chapati", "name": "Soft chapati", "track": "Bake", "time": 20, "base": 4, "emoji": "🫓", "ing": [["Flour", 250, "g"], ["Olive oil", 1, "tbsp"], ["Salt", 0.5, "tsp"]], "steps": [["Mix flour, salt and oil. Add water a splash at a time until the dough is soft and not sticky.", ["loosen"]], ["Rest 10 minutes. Divide into 6 balls and roll each very thin.", null], ["Cook in a hot dry pan about 1 minute per side. Press gently so it puffs. Wrap in a towel to keep soft.", null]], "water": "about 140 ml warm water"},
{"id": "flatbread-pizza", "name": "Flatbread pizza", "track": "Bake", "time": 25, "base": 2, "emoji": "🍕", "ing": [["Flour", 200, "g"], ["Baking powder", 1, "tsp"], ["Olive oil", 2, "tbsp"], ["Tinned tomatoes", 200, "g"], ["Garlic", 1, "clove"], ["Nutritional yeast", 1, "tbsp"], ["Spinach", 40, "g"], ["Salt", 0.75, "tsp"]], "steps": [["Make a quick dough: flour, baking powder, 1 tbsp oil, half the salt and water. Knead 2 minutes.", ["loosen"]], ["Simmer tomatoes with garlic and a pinch of salt for 8 minutes into a thick sauce.", ["simmer"]], ["Roll the dough thin, spread the sauce, add spinach and nutritional yeast. Bake at 230°C for 10 to 12 minutes.", ["roast-hot"]]], "water": "about 100 ml water", "hot": 1},
{"id": "potato-flatbread", "name": "2-ingredient potato flatbread", "track": "Bake", "time": 25, "base": 4, "emoji": "🥔", "ing": [["Potatoes", 300, "g"], ["Flour", 150, "g"], ["Salt", 0.5, "tsp"], ["Olive oil", 1, "tbsp"]], "steps": [["Boil potatoes until soft, drain and mash completely with the salt.", ["simmer"]], ["Mix in the flour and knead into a soft dough. Add a spoon of flour if sticky.", ["loosen"]], ["Roll into 6 thin rounds. Cook in a hot dry pan 1 to 2 minutes per side, brush with oil.", ["dry-crisp"]]], "hot": 1},
{"id": "banana-bread", "name": "Easy banana bread", "track": "Bake", "time": 60, "base": 8, "emoji": "🍌", "ing": [["Bananas", 3, "piece"], ["Flour", 250, "g"], ["Maple / agave", 4, "tbsp"], ["Olive oil", 4, "tbsp"], ["Baking powder", 2, "tsp"], ["Walnuts", 50, "g"], ["Salt", 0.25, "tsp"]], "steps": [["Mash very ripe bananas. Stir in maple and oil.", null], ["Fold in flour, baking powder, salt and chopped walnuts. Mix just until combined.", ["loosen"]], ["Pour into a lined loaf tin. Bake at 175°C for 45 to 50 minutes until a skewer comes out clean.", ["roast-hot"]]], "hot": 1},
{"id": "apple-jam-layer", "name": "Apple jam layer", "track": "Bake", "time": 20, "base": 6, "emoji": "🍯", "ing": [["Apples", 3, "piece"], ["Maple / agave", 2, "tbsp"], ["Lemon", 0.5, "piece"]], "steps": [["Chop apples small. Cook with maple, lemon juice and a splash of water on medium heat.", ["simmer"]], ["Cook 12 to 15 minutes, mashing, until thick and jammy. No sugar needed.", null], ["Cool. Use as the layer in bars, spread on toast or swirl into oats.", null]], "water": "about 3 tbsp water"},
{"id": "jammy-oat-bars", "name": "Jammy oat bars", "track": "Bake", "time": 45, "base": 9, "emoji": "🍎", "ing": [["Oats", 150, "g"], ["Flour", 60, "g"], ["Olive oil", 4, "tbsp"], ["Maple / agave", 3, "tbsp"], ["Baking powder", 0.5, "tsp"], ["Apples", 3, "piece"], ["Lemon", 0.5, "piece"], ["Salt", 0.25, "tsp"]], "steps": [["Cook chopped apples with lemon and a splash of water for 12 minutes into a thick jam layer.", ["simmer"]], ["Mix oats, flour, oil, maple, baking powder and salt into a crumbly dough. Press two thirds into a lined tin.", ["loosen"]], ["Spread the jam on top, sprinkle with the rest of the crumble. Bake at 180°C for 25 minutes until golden. Cool before cutting.", ["roast-hot"]]], "hot": 1},
{"id": "apple-crumble", "name": "Apple crumble", "track": "Bake", "time": 50, "base": 4, "emoji": "🥧", "ing": [["Apples", 4, "piece"], ["Oats", 80, "g"], ["Flour", 50, "g"], ["Maple / agave", 3, "tbsp"], ["Olive oil", 3, "tbsp"], ["Lemon", 0.5, "piece"], ["Walnuts", 30, "g"]], "steps": [["Slice apples into a baking dish. Toss with lemon juice and 1 tbsp maple.", ["salt-acid"]], ["Rub oats, flour, oil and the rest of the maple together with chopped walnuts until clumpy.", ["loosen"]], ["Cover the apples with crumble. Bake at 190°C for 30 minutes until bubbling and golden.", ["roast-hot"]]]},
{"id": "pb-oat-cookies", "name": "Peanut butter oat cookies", "track": "Bake", "time": 20, "base": 8, "emoji": "🍪", "ing": [["Oats", 120, "g"], ["Peanut butter", 4, "tbsp"], ["Maple / agave", 3, "tbsp"], ["Flour", 40, "g"], ["Baking powder", 0.5, "tsp"], ["Salt", 0.25, "tsp"]], "steps": [["Mix peanut butter and maple until smooth. Stir in oats, flour, baking powder and salt.", null], ["Add a spoon of water if crumbly. The dough should hold when pressed.", ["loosen"]], ["Scoop 8 balls, flatten on a lined tray. Bake at 175°C for 10 to 12 minutes. They firm up as they cool.", ["roast-hot"]]], "hot": 1},
{"id": "tahini-cookies", "name": "3-ingredient tahini cookies", "track": "Bake", "time": 20, "base": 8, "emoji": "🍪", "ing": [["Tahini", 120, "g"], ["Maple / agave", 4, "tbsp"], ["Flour", 100, "g"], ["Salt", 0.25, "tsp"]], "steps": [["Stir tahini and maple until glossy. Add salt.", null], ["Mix in the flour until a soft dough forms.", ["loosen"]], ["Roll into balls, flatten with a fork. Bake at 170°C for 10 to 12 minutes. Cool on the tray.", ["roast-hot"]]], "hot": 1},
{"id": "black-bean-brownies", "name": "Black bean brownies", "track": "Bake", "time": 35, "base": 9, "emoji": "🍫", "ing": [["Black beans", 240, "g"], ["Cocoa powder", 3, "tbsp"], ["Oats", 60, "g"], ["Maple / agave", 5, "tbsp"], ["Peanut butter", 2, "tbsp"], ["Baking powder", 0.5, "tsp"], ["Salt", 0.25, "tsp"]], "steps": [["Hack: drain and rinse the beans well. Blend everything until completely smooth.", ["soak-blend"]], ["Pour into a lined small tin. Smooth the top.", null], ["Bake at 180°C for 20 to 25 minutes. Cool fully, then chill for fudgy brownies. Nobody tastes the beans.", ["roast-hot"]]], "hot": 1},
{"id": "seed-crackers", "name": "Crunchy seed crackers", "track": "Bake", "time": 40, "base": 6, "emoji": "🥨", "ing": [["Sunflower seeds", 80, "g"], ["Sesame seeds", 40, "g"], ["Oats", 40, "g"], ["Olive oil", 2, "tbsp"], ["Salt", 0.5, "tsp"]], "steps": [["Mix seeds, oats and salt with oil and about 100 ml water. Rest 10 minutes so it turns into a sticky mass.", ["soak-blend"]], ["Press very thin onto a lined tray. Thin means crisp.", null], ["Bake at 170°C for 25 minutes, score into squares, bake 10 more until dry and golden.", ["dry-crisp", "roast-hot"]]], "water": "about 100 ml water"}
);


// ---- Yeast bakes ----
RECIPES.push(
{"id": "pillowy-naan", "name": "Pillowy yeast naan", "track": "Bake", "time": 90, "base": 4, "emoji": "🫓", "ing": [["Flour", 300, "g"], ["Dry yeast", 1, "tsp"], ["Olive oil", 2, "tbsp"], ["Garlic", 2, "clove"], ["Salt", 0.5, "tsp"]], "steps": [["Mix flour, yeast and salt. Add oil and warm water, then knead 5 minutes until soft and stretchy.", ["loosen"]], ["Cover and rest in a warm spot for 1 hour until doubled.", null], ["Divide into 4, roll out and cook in a very hot dry pan 1 to 2 minutes per side until puffed and charred. Brush with garlic oil.", ["dry-crisp"]]], "water": "about 170 ml warm water", "hot": 1},
{"id": "no-knead-bread", "name": "No-knead bread", "track": "Bake", "time": 180, "base": 8, "emoji": "🍞", "ing": [["Flour", 500, "g"], ["Dry yeast", 1, "tsp"], ["Salt", 2, "tsp"]], "steps": [["Stir flour, yeast, salt and water in a bowl until no dry flour is left. It will be sticky. No kneading.", ["loosen"]], ["Cover and leave 2 hours at room temperature, or overnight in the fridge, until bubbly.", null], ["Shape gently, rest 30 minutes. Bake in a hot, covered pot at 230°C for 30 minutes, then uncovered 10 more until deep golden.", ["roast-hot"]]], "water": "about 380 ml water", "hot": 1}
);

Object.assign(PHOTOS, {"smashed-potatoes": "/img/smashed-potatoes.jpg", "banana-nice-cream": "/img/banana-nice-cream.jpg", "tofu-feta": "/img/tofu-feta.jpg", "tortilla-chips": "/img/tortilla-chips.jpg", "chickpea-smash": "/img/chickpea-smash.jpg", "pb-banana-toast": "/img/pb-banana-toast.jpg", "veggie-cheese-sauce": "/img/veggie-cheese-sauce.jpg", "baked-oats": "/img/baked-oats.jpg", "mug-brownie": "/img/mug-brownie.jpg", "crispy-tofu-bites": "/img/crispy-tofu-bites.jpg", "peanut-noodles": "/img/peanut-noodles.jpg", "apple-nachos": "/img/apple-nachos.jpg", "creamy-tomato-soup": "/img/creamy-tomato-soup.jpg", "potato-kale-soup": "/img/potato-kale-soup.jpg", "carrot-curry-soup": "/img/carrot-curry-soup.jpg", "black-bean-soup": "/img/black-bean-soup.jpg", "minestrone": "/img/minestrone.jpg", "one-pot-chili": "/img/one-pot-chili.jpg", "one-pot-pasta": "/img/one-pot-pasta.jpg", "chickpea-tomato-rice": "/img/chickpea-tomato-rice.jpg", "spinach-dal": "/img/spinach-dal.jpg", "lentil-bolognese": "/img/lentil-bolognese.jpg", "peanut-stew": "/img/peanut-stew.jpg", "noodle-soup": "/img/noodle-soup.jpg", "quick-naan": "/img/quick-naan.jpg", "chapati": "/img/chapati.jpg", "flatbread-pizza": "/img/flatbread-pizza.jpg", "potato-flatbread": "/img/potato-flatbread.jpg", "banana-bread": "/img/banana-bread.jpg", "apple-jam-layer": "/img/apple-jam-layer.jpg", "jammy-oat-bars": "/img/jammy-oat-bars.jpg", "apple-crumble": "/img/apple-crumble.jpg", "pb-oat-cookies": "/img/pb-oat-cookies.jpg", "tahini-cookies": "/img/tahini-cookies.jpg", "black-bean-brownies": "/img/black-bean-brownies.jpg", "seed-crackers": "/img/seed-crackers.jpg"});
RECIPES.forEach(function (r) { r.photo = PHOTOS[r.id] || null; });
const STARTER = ["Rice","Onion","Garlic","Olive oil","Salt","Chickpeas"];

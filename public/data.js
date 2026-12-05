// Veganew data. Amounts are for base_servings and stored in metric (g, ml, tsp, tbsp, piece, clove, pinch).
const CATS = {
  "Grains & starch": ["Rice","Oats","Pasta","Potatoes","Flour","Quinoa","Noodles","Bread","Tortillas"],
  "Legumes & protein": ["Black beans","Kidney beans","Red lentils","Green/brown lentils","Chickpeas","White beans","Tofu","Tempeh","Edamame","Peas"],
  "Veg & fruit": ["Onion","Garlic","Carrots","Cabbage","Kale","Spinach","Beets","Tinned tomatoes","Lemon","Bananas","Apples"],
  "Nuts & seeds": ["Cashews","Walnuts","Sunflower seeds","Tahini","Peanut butter","Almonds","Sesame seeds"],
  "Flavour shelf": ["Salt","Olive oil","Soy sauce","Cumin","Paprika","Curry powder","Chilli","Nutritional yeast"],
  "Baking & sweet": ["Cocoa powder","Maple / agave","Baking powder"]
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
const EMOJI = {"Rice":"🍚","Oats":"🌾","Pasta":"🍝","Potatoes":"🥔","Flour":"🌾","Quinoa":"🌱","Noodles":"🍜","Bread":"🍞","Tortillas":"🫓",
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
RECIPES.forEach(function (r) { r.photo = PHOTOS[r.id] || null; });
const STARTER = ["Rice","Onion","Garlic","Olive oil","Salt","Chickpeas"];

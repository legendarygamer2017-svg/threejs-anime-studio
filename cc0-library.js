// CC0 library + huge open world (Kenney packs, CC0-1.0 verified on kenney.nl pack pages 2026-12-25).
// Models stream on demand via jsDelivr mirror of the Kenney GLBs (CORS *); nothing loads until used.
// Full catalogue: 50 packs / 4,764 models. Curated selector below: 242 models in 7 categories.
export const CC0_BASE='https://raw.githubusercontent.com/Hidencod/tge-assets/main/';
export const CC0_CATALOG_URL=CC0_BASE+'catalog.json';
export const CC0_CATEGORIES=['Characters','Animals','Buildings','Structures','Vehicles','Nature','Objects'];
const RAW=[["Characters","Character female a","mini-characters","packs/mini-characters/character-female-a.glb",1.7],["Characters","Character female b","mini-characters","packs/mini-characters/character-female-b.glb",1.7],["Characters","Character female c","mini-characters","packs/mini-characters/character-female-c.glb",1.7],["Characters","Character female d","mini-characters","packs/mini-characters/character-female-d.glb",1.7],["Characters","Character female e","mini-characters","packs/mini-characters/character-female-e.glb",1.7],["Characters","Character female f","mini-characters","packs/mini-characters/character-female-f.glb",1.7],["Characters","Character male a","mini-characters","packs/mini-characters/character-male-a.glb",1.7],["Characters","Character male b","mini-characters","packs/mini-characters/character-male-b.glb",1.7],["Characters","Character male c","mini-characters","packs/mini-characters/character-male-c.glb",1.7],["Characters","Character male d","mini-characters","packs/mini-characters/character-male-d.glb",1.7],["Characters","Character male e","mini-characters","packs/mini-characters/character-male-e.glb",1.7],["Characters","Character male f","mini-characters","packs/mini-characters/character-male-f.glb",1.7],["Characters","Wheelchair","mini-characters","packs/mini-characters/wheelchair.glb",1.7],["Characters","Character a","blocky-characters","packs/blocky-characters/character-a.glb",1.7],["Characters","Character b","blocky-characters","packs/blocky-characters/character-b.glb",1.7],["Characters","Character c","blocky-characters","packs/blocky-characters/character-c.glb",1.7],["Characters","Character d","blocky-characters","packs/blocky-characters/character-d.glb",1.7],["Characters","Character e","blocky-characters","packs/blocky-characters/character-e.glb",1.7],["Characters","Character f","blocky-characters","packs/blocky-characters/character-f.glb",1.7],["Characters","Character g","blocky-characters","packs/blocky-characters/character-g.glb",1.7],["Characters","Character h","blocky-characters","packs/blocky-characters/character-h.glb",1.7],["Characters","Character i","blocky-characters","packs/blocky-characters/character-i.glb",1.7],["Characters","Character j","blocky-characters","packs/blocky-characters/character-j.glb",1.7],["Characters","Character k","blocky-characters","packs/blocky-characters/character-k.glb",1.7],["Characters","Character l","blocky-characters","packs/blocky-characters/character-l.glb",1.7],["Characters","Adventurer","animated-characters-protagonists","packs/animated-characters-protagonists/adventurer.glb",1.7],["Characters","Cyborg feminine","animated-characters-protagonists","packs/animated-characters-protagonists/cyborg-feminine.glb",1.7],["Characters","Skater feminine","animated-characters-protagonists","packs/animated-characters-protagonists/skater-feminine.glb",1.7],["Characters","Skater masculine","animated-characters-protagonists","packs/animated-characters-protagonists/skater-masculine.glb",1.7],["Characters","Criminal masculine","animated-characters-protagonists","packs/animated-characters-protagonists/criminal-masculine.glb",1.7],["Characters","Astronauta","space-kit","packs/space-kit/astronauta.glb",1.7],["Characters","Astronautb","space-kit","packs/space-kit/astronautb.glb",1.7],["Characters","Alien","space-kit","packs/space-kit/alien.glb",1.7],["Characters","Character human","mini-dungeon","packs/mini-dungeon/character-human.glb",1.7],["Characters","Character orc","mini-dungeon","packs/mini-dungeon/character-orc.glb",1.7],["Characters","Character ghost","graveyard-kit","packs/graveyard-kit/character-ghost.glb",1.7],["Characters","Character vampire","graveyard-kit","packs/graveyard-kit/character-vampire.glb",1.7],["Characters","Character zombie","graveyard-kit","packs/graveyard-kit/character-zombie.glb",1.7],["Animals","Animal cat","cube-pets","packs/cube-pets/animal-cat.glb",1.1],["Animals","Animal dog","cube-pets","packs/cube-pets/animal-dog.glb",1.1],["Animals","Animal bunny","cube-pets","packs/cube-pets/animal-bunny.glb",1.1],["Animals","Animal cow","cube-pets","packs/cube-pets/animal-cow.glb",1.1],["Animals","Animal pig","cube-pets","packs/cube-pets/animal-pig.glb",1.1],["Animals","Animal fox","cube-pets","packs/cube-pets/animal-fox.glb",1.1],["Animals","Animal deer","cube-pets","packs/cube-pets/animal-deer.glb",1.1],["Animals","Animal elephant","cube-pets","packs/cube-pets/animal-elephant.glb",1.1],["Animals","Animal giraffe","cube-pets","packs/cube-pets/animal-giraffe.glb",1.1],["Animals","Animal lion","cube-pets","packs/cube-pets/animal-lion.glb",1.1],["Animals","Animal tiger","cube-pets","packs/cube-pets/animal-tiger.glb",1.1],["Animals","Animal panda","cube-pets","packs/cube-pets/animal-panda.glb",1.1],["Animals","Animal penguin","cube-pets","packs/cube-pets/animal-penguin.glb",1.1],["Animals","Animal koala","cube-pets","packs/cube-pets/animal-koala.glb",1.1],["Animals","Animal monkey","cube-pets","packs/cube-pets/animal-monkey.glb",1.1],["Animals","Animal parrot","cube-pets","packs/cube-pets/animal-parrot.glb",1.1],["Animals","Animal bee","cube-pets","packs/cube-pets/animal-bee.glb",1.1],["Animals","Animal chick","cube-pets","packs/cube-pets/animal-chick.glb",1.1],["Animals","Animal crab","cube-pets","packs/cube-pets/animal-crab.glb",1.1],["Animals","Animal fish","cube-pets","packs/cube-pets/animal-fish.glb",1.1],["Animals","Animal hog","cube-pets","packs/cube-pets/animal-hog.glb",1.1],["Animals","Animal beaver","cube-pets","packs/cube-pets/animal-beaver.glb",1.1],["Animals","Animal polar","cube-pets","packs/cube-pets/animal-polar.glb",1.1],["Buildings","Building a","city-kit-commercial","packs/city-kit-commercial/building-a.glb",22],["Buildings","Building b","city-kit-commercial","packs/city-kit-commercial/building-b.glb",22],["Buildings","Building c","city-kit-commercial","packs/city-kit-commercial/building-c.glb",22],["Buildings","Building d","city-kit-commercial","packs/city-kit-commercial/building-d.glb",22],["Buildings","Building e","city-kit-commercial","packs/city-kit-commercial/building-e.glb",22],["Buildings","Building f","city-kit-commercial","packs/city-kit-commercial/building-f.glb",22],["Buildings","Building g","city-kit-commercial","packs/city-kit-commercial/building-g.glb",22],["Buildings","Building h","city-kit-commercial","packs/city-kit-commercial/building-h.glb",22],["Buildings","Building skyscraper a","city-kit-commercial","packs/city-kit-commercial/building-skyscraper-a.glb",22],["Buildings","Building skyscraper b","city-kit-commercial","packs/city-kit-commercial/building-skyscraper-b.glb",22],["Buildings","Building skyscraper c","city-kit-commercial","packs/city-kit-commercial/building-skyscraper-c.glb",22],["Buildings","Building skyscraper d","city-kit-commercial","packs/city-kit-commercial/building-skyscraper-d.glb",22],["Buildings","Building skyscraper e","city-kit-commercial","packs/city-kit-commercial/building-skyscraper-e.glb",22],["Buildings","Building type a","city-kit-suburban","packs/city-kit-suburban/building-type-a.glb",9],["Buildings","Building type b","city-kit-suburban","packs/city-kit-suburban/building-type-b.glb",9],["Buildings","Building type c","city-kit-suburban","packs/city-kit-suburban/building-type-c.glb",9],["Buildings","Building type d","city-kit-suburban","packs/city-kit-suburban/building-type-d.glb",9],["Buildings","Building type e","city-kit-suburban","packs/city-kit-suburban/building-type-e.glb",9],["Buildings","Building type f","city-kit-suburban","packs/city-kit-suburban/building-type-f.glb",9],["Buildings","Building type g","city-kit-suburban","packs/city-kit-suburban/building-type-g.glb",9],["Buildings","Building type h","city-kit-suburban","packs/city-kit-suburban/building-type-h.glb",9],["Buildings","Building type i","city-kit-suburban","packs/city-kit-suburban/building-type-i.glb",9],["Buildings","Building type j","city-kit-suburban","packs/city-kit-suburban/building-type-j.glb",9],["Buildings","Building a","city-kit-industrial","packs/city-kit-industrial/building-a.glb",14],["Buildings","Building b","city-kit-industrial","packs/city-kit-industrial/building-b.glb",14],["Buildings","Building c","city-kit-industrial","packs/city-kit-industrial/building-c.glb",14],["Buildings","Building d","city-kit-industrial","packs/city-kit-industrial/building-d.glb",14],["Buildings","Building e","city-kit-industrial","packs/city-kit-industrial/building-e.glb",14],["Buildings","Building f","city-kit-industrial","packs/city-kit-industrial/building-f.glb",14],["Buildings","Building g","city-kit-industrial","packs/city-kit-industrial/building-g.glb",14],["Buildings","Building h","city-kit-industrial","packs/city-kit-industrial/building-h.glb",14],["Buildings","Building castle","hexagon-kit","packs/hexagon-kit/building-castle.glb",10],["Buildings","Building house","hexagon-kit","packs/hexagon-kit/building-house.glb",10],["Buildings","Building cabin","hexagon-kit","packs/hexagon-kit/building-cabin.glb",10],["Buildings","Building farm","hexagon-kit","packs/hexagon-kit/building-farm.glb",10],["Buildings","Building market","hexagon-kit","packs/hexagon-kit/building-market.glb",10],["Buildings","Building mill","hexagon-kit","packs/hexagon-kit/building-mill.glb",10],["Buildings","Building wizard tower","hexagon-kit","packs/hexagon-kit/building-wizard-tower.glb",10],["Buildings","Building tower","hexagon-kit","packs/hexagon-kit/building-tower.glb",10],["Buildings","Building village","hexagon-kit","packs/hexagon-kit/building-village.glb",10],["Buildings","Building archery","hexagon-kit","packs/hexagon-kit/building-archery.glb",10],["Buildings","Building mine","hexagon-kit","packs/hexagon-kit/building-mine.glb",10],["Buildings","Building port","hexagon-kit","packs/hexagon-kit/building-port.glb",10],["Buildings","Building dock","hexagon-kit","packs/hexagon-kit/building-dock.glb",10],["Buildings","Building watermill","hexagon-kit","packs/hexagon-kit/building-watermill.glb",10],["Buildings","Building smelter","hexagon-kit","packs/hexagon-kit/building-smelter.glb",10],["Structures","Tower square","castle-kit","packs/castle-kit/tower-square.glb",12],["Structures","Tower hexagon top","castle-kit","packs/castle-kit/tower-hexagon-top.glb",12],["Structures","Gate","castle-kit","packs/castle-kit/gate.glb",12],["Structures","Wall","castle-kit","packs/castle-kit/wall.glb",12],["Structures","Wall corner","castle-kit","packs/castle-kit/wall-corner.glb",12],["Structures","Bridge draw","castle-kit","packs/castle-kit/bridge-draw.glb",12],["Structures","Siege catapult","castle-kit","packs/castle-kit/siege-catapult.glb",12],["Structures","Siege ballista","castle-kit","packs/castle-kit/siege-ballista.glb",12],["Structures","Siege tower","castle-kit","packs/castle-kit/siege-tower.glb",12],["Structures","Flag","castle-kit","packs/castle-kit/flag.glb",12],["Structures","Windmill","fantasy-town-kit","packs/fantasy-town-kit/windmill.glb",9],["Structures","Watermill","fantasy-town-kit","packs/fantasy-town-kit/watermill.glb",9],["Structures","Fountain round","fantasy-town-kit","packs/fantasy-town-kit/fountain-round.glb",9],["Structures","Stall green","fantasy-town-kit","packs/fantasy-town-kit/stall-green.glb",9],["Structures","Stall red","fantasy-town-kit","packs/fantasy-town-kit/stall-red.glb",9],["Structures","Lantern","fantasy-town-kit","packs/fantasy-town-kit/lantern.glb",9],["Structures","Fence","fantasy-town-kit","packs/fantasy-town-kit/fence.glb",9],["Structures","Hedge large","fantasy-town-kit","packs/fantasy-town-kit/hedge-large.glb",9],["Structures","Chimney","fantasy-town-kit","packs/fantasy-town-kit/chimney.glb",9],["Structures","Castle gate","pirate-kit","packs/pirate-kit/castle-gate.glb",8],["Structures","Castle wall","pirate-kit","packs/pirate-kit/castle-wall.glb",8],["Structures","Castle door","pirate-kit","packs/pirate-kit/castle-door.glb",8],["Structures","Cannon","pirate-kit","packs/pirate-kit/cannon.glb",8],["Structures","Tower complete large","pirate-kit","packs/pirate-kit/tower-complete-large.glb",8],["Structures","Tower watch","pirate-kit","packs/pirate-kit/tower-watch.glb",8],["Structures","Hangar largea","space-kit","packs/space-kit/hangar-largea.glb",14],["Structures","Hangar rounda","space-kit","packs/space-kit/hangar-rounda.glb",14],["Structures","Rocket topa","space-kit","packs/space-kit/rocket-topa.glb",14],["Structures","Structure detailed","space-kit","packs/space-kit/structure-detailed.glb",14],["Structures","Satellitedish large","space-kit","packs/space-kit/satellitedish-large.glb",14],["Structures","Gate complex","space-kit","packs/space-kit/gate-complex.glb",14],["Structures","Turret double","space-kit","packs/space-kit/turret-double.glb",14],["Structures","Bridge pillar","city-kit-roads","packs/city-kit-roads/bridge-pillar.glb",7],["Structures","Electricity pole","city-kit-roads","packs/city-kit-roads/electricity-pole.glb",7],["Structures","Construction barrier","city-kit-roads","packs/city-kit-roads/construction-barrier.glb",7],["Structures","Dumpster","city-kit-roads","packs/city-kit-roads/dumpster.glb",7],["Vehicles","Sedan","car-kit","packs/car-kit/sedan.glb",4.6],["Vehicles","Suv","car-kit","packs/car-kit/suv.glb",4.6],["Vehicles","Taxi","car-kit","packs/car-kit/taxi.glb",4.6],["Vehicles","Police","car-kit","packs/car-kit/police.glb",4.6],["Vehicles","Ambulance","car-kit","packs/car-kit/ambulance.glb",4.6],["Vehicles","Firetruck","car-kit","packs/car-kit/firetruck.glb",4.6],["Vehicles","Garbage truck","car-kit","packs/car-kit/garbage-truck.glb",4.6],["Vehicles","Delivery","car-kit","packs/car-kit/delivery.glb",4.6],["Vehicles","Van","car-kit","packs/car-kit/van.glb",4.6],["Vehicles","Truck","car-kit","packs/car-kit/truck.glb",4.6],["Vehicles","Tractor","car-kit","packs/car-kit/tractor.glb",4.6],["Vehicles","Race","car-kit","packs/car-kit/race.glb",4.6],["Vehicles","Hatchback sports","car-kit","packs/car-kit/hatchback-sports.glb",4.6],["Vehicles","Sedan sports","car-kit","packs/car-kit/sedan-sports.glb",4.6],["Vehicles","Suv luxury","car-kit","packs/car-kit/suv-luxury.glb",4.6],["Vehicles","Boat sail a","watercraft-kit","packs/watercraft-kit/boat-sail-a.glb",12],["Vehicles","Boat speed a","watercraft-kit","packs/watercraft-kit/boat-speed-a.glb",12],["Vehicles","Boat fishing small","watercraft-kit","packs/watercraft-kit/boat-fishing-small.glb",12],["Vehicles","Boat row large","watercraft-kit","packs/watercraft-kit/boat-row-large.glb",12],["Vehicles","Boat house a","watercraft-kit","packs/watercraft-kit/boat-house-a.glb",12],["Vehicles","Ship large","watercraft-kit","packs/watercraft-kit/ship-large.glb",12],["Vehicles","Ship cargo a","watercraft-kit","packs/watercraft-kit/ship-cargo-a.glb",12],["Vehicles","Ship ocean liner","watercraft-kit","packs/watercraft-kit/ship-ocean-liner.glb",12],["Vehicles","Boat tug a","watercraft-kit","packs/watercraft-kit/boat-tug-a.glb",12],["Vehicles","Train locomotive a","train-kit","packs/train-kit/train-locomotive-a.glb",14],["Vehicles","Train electric bullet a","train-kit","packs/train-kit/train-electric-bullet-a.glb",14],["Vehicles","Train electric city a","train-kit","packs/train-kit/train-electric-city-a.glb",14],["Vehicles","Train tram modern","train-kit","packs/train-kit/train-tram-modern.glb",14],["Vehicles","Train carriage container red","train-kit","packs/train-kit/train-carriage-container-red.glb",14],["Vehicles","Train carriage tank","train-kit","packs/train-kit/train-carriage-tank.glb",14],["Vehicles","Craft racer","space-kit","packs/space-kit/craft-racer.glb",8],["Vehicles","Craft cargoa","space-kit","packs/space-kit/craft-cargoa.glb",8],["Vehicles","Craft miner","space-kit","packs/space-kit/craft-miner.glb",8],["Vehicles","Rover","space-kit","packs/space-kit/rover.glb",8],["Vehicles","Monorail trainfront","space-kit","packs/space-kit/monorail-trainfront.glb",8],["Nature","Tree oak","nature-kit","packs/nature-kit/tree-oak.glb",6],["Nature","Tree pinedefaulta","nature-kit","packs/nature-kit/tree-pinedefaulta.glb",6],["Nature","Tree pinetallb","nature-kit","packs/nature-kit/tree-pinetallb.glb",6],["Nature","Tree palm","nature-kit","packs/nature-kit/tree-palm.glb",6],["Nature","Tree default","nature-kit","packs/nature-kit/tree-default.glb",6],["Nature","Tree detailed","nature-kit","packs/nature-kit/tree-detailed.glb",6],["Nature","Tree fat","nature-kit","packs/nature-kit/tree-fat.glb",6],["Nature","Plant bushlarge","nature-kit","packs/nature-kit/plant-bushlarge.glb",6],["Nature","Flower reda","nature-kit","packs/nature-kit/flower-reda.glb",6],["Nature","Flower purplea","nature-kit","packs/nature-kit/flower-purplea.glb",6],["Nature","Flower yellowa","nature-kit","packs/nature-kit/flower-yellowa.glb",6],["Nature","Mushroom redgroup","nature-kit","packs/nature-kit/mushroom-redgroup.glb",6],["Nature","Rock largea","nature-kit","packs/nature-kit/rock-largea.glb",6],["Nature","Stone largea","nature-kit","packs/nature-kit/stone-largea.glb",6],["Nature","Cliff large rock","nature-kit","packs/nature-kit/cliff-large-rock.glb",6],["Nature","Tent detailedopen","nature-kit","packs/nature-kit/tent-detailedopen.glb",6],["Nature","Campfire logs","nature-kit","packs/nature-kit/campfire-logs.glb",6],["Nature","Log stacklarge","nature-kit","packs/nature-kit/log-stacklarge.glb",6],["Nature","Bridge wood","nature-kit","packs/nature-kit/bridge-wood.glb",6],["Nature","Statue obelisk","nature-kit","packs/nature-kit/statue-obelisk.glb",6],["Objects","Beddouble","furniture-kit","packs/furniture-kit/beddouble.glb",2.2],["Objects","Loungechair","furniture-kit","packs/furniture-kit/loungechair.glb",2.2],["Objects","Table","furniture-kit","packs/furniture-kit/table.glb",2.2],["Objects","Chair","furniture-kit","packs/furniture-kit/chair.glb",2.2],["Objects","Desk","furniture-kit","packs/furniture-kit/desk.glb",2.2],["Objects","Bookcaseopen","furniture-kit","packs/furniture-kit/bookcaseopen.glb",2.2],["Objects","Bathtub","furniture-kit","packs/furniture-kit/bathtub.glb",2.2],["Objects","Kitchenfridge","furniture-kit","packs/furniture-kit/kitchenfridge.glb",2.2],["Objects","Cabinettelevision","furniture-kit","packs/furniture-kit/cabinettelevision.glb",2.2],["Objects","Lamproundfloor","furniture-kit","packs/furniture-kit/lamproundfloor.glb",2.2],["Objects","Pottedplant","furniture-kit","packs/furniture-kit/pottedplant.glb",2.2],["Objects","Loungesofa","furniture-kit","packs/furniture-kit/loungesofa.glb",2.2],["Objects","Rugrectangle","furniture-kit","packs/furniture-kit/rugrectangle.glb",2.2],["Objects","Apple","food-kit","packs/food-kit/apple.glb",0.8],["Objects","Banana","food-kit","packs/food-kit/banana.glb",0.8],["Objects","Cake","food-kit","packs/food-kit/cake.glb",0.8],["Objects","Burger","food-kit","packs/food-kit/burger.glb",0.8],["Objects","Pizza","food-kit","packs/food-kit/pizza.glb",0.8],["Objects","Cheese","food-kit","packs/food-kit/cheese.glb",0.8],["Objects","Barrel","food-kit","packs/food-kit/barrel.glb",0.8],["Objects","Wine red","food-kit","packs/food-kit/wine-red.glb",0.8],["Objects","Cupcake","food-kit","packs/food-kit/cupcake.glb",0.8],["Objects","Donut","food-kit","packs/food-kit/donut.glb",0.8],["Objects","Tent","survival-kit","packs/survival-kit/tent.glb",2.0],["Objects","Barrel","survival-kit","packs/survival-kit/barrel.glb",2.0],["Objects","Box large","survival-kit","packs/survival-kit/box-large.glb",2.0],["Objects","Bucket","survival-kit","packs/survival-kit/bucket.glb",2.0],["Objects","Bedroll","survival-kit","packs/survival-kit/bedroll.glb",2.0],["Objects","Blaster a","blaster-kit","packs/blaster-kit/blaster-a.glb",1.0],["Objects","Blaster b","blaster-kit","packs/blaster-kit/blaster-b.glb",1.0],["Objects","Blaster c","blaster-kit","packs/blaster-kit/blaster-c.glb",1.0],["Objects","Blaster d","blaster-kit","packs/blaster-kit/blaster-d.glb",1.0],["Objects","Blaster e","blaster-kit","packs/blaster-kit/blaster-e.glb",1.0],["Objects","Blaster f","blaster-kit","packs/blaster-kit/blaster-f.glb",1.0],["Objects","Chest","mini-dungeon","packs/mini-dungeon/chest.glb",2.0],["Objects","Coin","mini-dungeon","packs/mini-dungeon/coin.glb",2.0],["Objects","Column","mini-dungeon","packs/mini-dungeon/column.glb",2.0],["Objects","Gate","mini-dungeon","packs/mini-dungeon/gate.glb",2.0],["Objects","Banner","mini-dungeon","packs/mini-dungeon/banner.glb",2.0],["Objects","Chair","mini-dungeon","packs/mini-dungeon/chair.glb",2.0],["Objects","Present a cube","holiday-kit","packs/holiday-kit/present-a-cube.glb",4],["Objects","Snowman","holiday-kit","packs/holiday-kit/snowman.glb",4],["Objects","Bench","holiday-kit","packs/holiday-kit/bench.glb",4],["Objects","Tree decorated","holiday-kit","packs/holiday-kit/tree-decorated.glb",4]];
export const CC0_LIBRARY=RAW.map(([cat,label,pack,file,target])=>({cat,label,pack,file,target,id:file.replace(/^packs\//,'').replace(/\.glb$/,'')}));
// KayKit Adventurers (CC0 in repo LICENSE.txt, verified 2026-12-25) — rigged/animated NPC heroes.
const KAY='https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/main/addons/kaykit_character_pack_adventures/Characters/gltf/';
for(const n of['Knight','Mage','Rogue','Rogue_Hooded','Barbarian'])
 CC0_LIBRARY.push({cat:'Characters',label:'KayKit '+n.replace('_',' '),pack:'kaykit-adventurers',
  file:'kaykit/'+n+'.glb',url:KAY+n+'.glb',target:1.8,id:'kaykit/'+n});
// Kenney modular dungeon / cave set pieces (CC0) for the dungeon zone.
for(const [pack,names] of[['modular-dungeon-kit','corridor corridor-wide room-large room-small gate gate-metal-bars stairs'],
 ['modular-cave-kit','corridor room-large gate-rock stairs'],
 ['mini-dungeon','chest trap column banner weapon-sword key potion']])
 for(const n of names.split(' '))CC0_LIBRARY.push({cat:'Structures',
  label:n.replace(/-/g,' '),pack,file:'packs/'+pack+'/'+n+'.glb',target:7,id:pack+'/'+n});

export function createCC0(THREE,loader,SkeletonUtils,scene,onStatus=()=>{}){
 const cache=new Map(),mixers=[];
 const addedGroup=new THREE.Group();addedGroup.name='cc0-added';scene.add(addedGroup);
 const worldGroup=new THREE.Group();worldGroup.name='cc0-open-world';worldGroup.visible=false;scene.add(worldGroup);
 let addedCount=0,worldBuilt=false,worldCount=0,worldUnique=0;
 function load(entry){
  if(cache.has(entry.file))return cache.get(entry.file);
  const urls=entry.url?[entry.url,entry.url]:[CC0_BASE+entry.file,CC0_BASE+entry.file,
   'https://cdn.jsdelivr.net/gh/Hidencod/tge-assets@main/'+entry.file];
  const p=new Promise((resolve,reject)=>{
   const tryLoad=i=>loader.load(urls[i],gltf=>{
    const inner=gltf.scene;
    inner.traverse(o=>{if(o.isMesh){o.receiveShadow=true;
     o.castShadow=['Buildings','Structures'].includes(entry.cat);
     const mats=Array.isArray(o.material)?o.material:[o.material];
     for(const m of mats){if(!m)continue;m.envMapIntensity=0.75;
      if(m.map)m.map.anisotropy=8;
      if('roughness' in m)m.roughness=Math.max(0.42,m.roughness??0.8);}}});
    const box=new THREE.Box3().setFromObject(inner),size=box.getSize(new THREE.Vector3());
    const maxDim=Math.max(size.x,size.y,size.z)||1,s=(entry.target||2)/maxDim;
    inner.scale.setScalar(s);
    const box2=new THREE.Box3().setFromObject(inner),c=box2.getCenter(new THREE.Vector3());
    inner.position.x-=c.x;inner.position.z-=c.z;inner.position.y-=box2.min.y;
    const wrap=new THREE.Group();wrap.add(inner);
    wrap.userData={entry,animations:gltf.animations||[],height:size.y*s};
    resolve(wrap);
   },undefined,err=>{if(i+1<urls.length)setTimeout(()=>tryLoad(i+1),600*(i+1));else reject(err);});
   tryLoad(0);});
  cache.set(entry.file,p);return p;}
 async function place(entry,parent,x,z,rotY=0,scale=1,animate=false){
  const base=await load(entry),obj=SkeletonUtils.clone(base);
  obj.position.set(x,0,z);obj.rotation.y=rotY;obj.scale.setScalar(scale);
  obj.userData.entry=entry;parent.add(obj);
  if(animate&&base.userData.animations.length){
   const mixer=new THREE.AnimationMixer(obj);
   mixer.clipAction(base.userData.animations[0]).play();mixers.push(mixer);}
  return obj;}
 async function add(entry,heroX=0){
  const a=addedCount*2.4,r=Math.max(2.3,(entry.target||2)*0.85)+(addedCount%3)*0.9;
  const obj=await place(entry,addedGroup,heroX+Math.sin(a)*r,Math.cos(a)*r*0.7,-a,1,true);
  obj.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  addedCount++;onStatus('＋ Added '+entry.label+' ('+entry.pack+', CC0) — '+addedCount+' in scene.');
  return obj;}
 function clearAdded(){addedGroup.clear();addedCount=0;mixers.length=0;onStatus('CC0 added objects cleared.');}
 // ---- huge open world: 520m x 520m, districts, roads, river, harbour ----
 function groundTex(kind,repeat){
  const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d');
  const base={grass:'#4e8a42',asphalt:'#34383e',sand:'#e3cd96',stone:'#a99f8a',water:'#2e7fb8'}[kind];
  g.fillStyle=base;g.fillRect(0,0,512,512);
  for(let i=0;i<26000;i++){const x=Math.random()*512,y=Math.random()*512;
   if(kind==='grass'){g.strokeStyle=`rgba(${34+Math.random()*44},${92+Math.random()*58},34,.30)`;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-0.5)*4,y-3-Math.random()*6);g.stroke();}
   else if(kind==='water'){g.strokeStyle=`rgba(190,230,255,${0.10+Math.random()*0.25})`;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+14+Math.random()*30,y+(Math.random()-0.5)*3);g.stroke();}
   else{g.fillStyle=`rgba(${Math.random()*255|0},${Math.random()*255|0},${Math.random()*255|0},.07)`;
    g.fillRect(x,y,2.4,2.4);}}
  if(kind==='stone'){g.strokeStyle='rgba(70,62,48,.85)';g.lineWidth=6;
   for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,512);g.stroke();
    g.beginPath();g.moveTo(0,i*128);g.lineTo(512,i*128);g.stroke();}}
  if(kind==='asphalt'){g.fillStyle='rgba(255,255,255,.05)';
   for(let i=0;i<40;i++)g.fillRect(Math.random()*512,Math.random()*512,60,3);}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.repeat.set(repeat,repeat);t.anisotropy=16;t.colorSpace=THREE.SRGBColorSpace;return t;}
 function flat(w,d,color,x,z,y=0.02,opacity=1,kind=null){
  const tex=kind?groundTex(kind,Math.max(2,Math.round(Math.max(w,d)/14))):null;
  const mat=kind==='water'
   ?new THREE.MeshPhysicalMaterial({map:tex,color:0x9fd4ee,roughness:0.07,metalness:0.05,
     transparent:true,opacity:0.92,envMapIntensity:1.9,bumpMap:tex,bumpScale:0.35})
   :new THREE.MeshStandardMaterial({map:tex,color:tex?0xffffff:color,
     roughness:kind==='stone'?0.55:0.94,metalness:kind==='stone'?0.04:0,
     envMapIntensity:kind==='stone'?0.8:0.35,bumpMap:tex,bumpScale:kind?0.5:0,
     transparent:opacity<1,opacity});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;
  m.userData.always=true;worldGroup.add(m);return m;}
 function skyAndClouds(){
  const sky=new THREE.Mesh(new THREE.SphereGeometry(780,28,16),new THREE.ShaderMaterial({
   side:THREE.BackSide,depthWrite:false,fog:false,
   vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:`varying vec3 vP;void main(){float h=normalize(vP).y;
    vec3 c=h>0.12?mix(vec3(0.62,0.80,0.92),vec3(0.18,0.42,0.72),smoothstep(0.12,0.75,h))
     :mix(vec3(0.98,0.88,0.72),vec3(0.62,0.80,0.92),smoothstep(-0.08,0.12,h));
    gl_FragColor=vec4(c,1.0);}`}));
  sky.userData.always=true;worldGroup.add(sky);
  const cv=document.createElement('canvas');cv.width=256;cv.height=128;const g=cv.getContext('2d');
  for(let i=0;i<26;i++){const x=40+Math.random()*176,y=45+Math.random()*42,r=18+Math.random()*30;
   const gr=g.createRadialGradient(x,y,2,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.85)');
   gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;
   g.beginPath();g.arc(x,y,r,0,6.29);g.fill();}
  const tex=new THREE.CanvasTexture(cv);
  for(let i=0;i<36;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial(
    {map:tex,transparent:true,opacity:0.55+Math.random()*0.35,depthWrite:false,fog:false}));
   const a=Math.random()*6.28,r=180+Math.random()*360;
   sp.position.set(Math.sin(a)*r,85+Math.random()*70,Math.cos(a)*r);
   sp.scale.set(90+Math.random()*90,30+Math.random()*26,1);
   sp.userData.always=true;worldGroup.add(sp);}}
 function label(text,x,z,color='#ffffff'){
  const cv=document.createElement('canvas');cv.width=512;cv.height=96;
  const g=cv.getContext('2d');g.font='bold 52px system-ui';g.textAlign='center';
  g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=10;g.fillStyle=color;g.fillText(text,256,62);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthTest:false}));
  sp.scale.set(34,6.4,1);sp.position.set(x,26,z);sp.userData.always=true;worldGroup.add(sp);}
 let seed=1234567;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
 const pick=arr=>arr[Math.floor(rnd()*arr.length)];
 const pool=(cat,packs)=>CC0_LIBRARY.filter(e=>e.cat===cat&&(!packs||packs.includes(e.pack)));
 async function buildWorld(){
  if(worldBuilt){worldGroup.visible=true;return{count:worldCount,unique:worldUnique};}
  onStatus('🌍 Building huge open world — loading CC0 models…');
  skyAndClouds();
  flat(560,560,0x77b06a,0,0,0,1,'grass');                       // grass base 560m
  flat(16,560,0x3c4148,0,0,0.03,1,'asphalt');flat(560,16,0x3c4148,0,0,0.035,1,'asphalt');
  flat(3,560,0xcfc8b8,-9.5,0,0.04,1,'stone');flat(3,560,0xcfc8b8,9.5,0,0.04,1,'stone');
  flat(560,3,0xcfc8b8,0,-9.5,0.045,1,'stone');flat(560,3,0xcfc8b8,0,9.5,0.045,1,'stone');
  for(let d=-268;d<=268;d+=12){if(Math.abs(d)>16){flat(0.45,6,0xf5d76a,0,d,0.055);
   flat(6,0.45,0xffffff,d,0,0.055);}} // cross roads
  flat(560,34,0x4a90c2,0,200,0.04,1,'water');                   // river / harbour water
  flat(560,10,0xe6d29a,0,178,0.045,1,'sand');                  // beach
  const plaza=new THREE.Mesh(new THREE.CircleGeometry(20,40),
   new THREE.MeshStandardMaterial({map:groundTex('stone',10),bumpMap:groundTex('stone',10),bumpScale:0.4,roughness:0.42,metalness:0.05,envMapIntensity:0.9}));
  plaza.rotation.x=-Math.PI/2;plaza.position.y=0.05;plaza.receiveShadow=true;
  plaza.userData.always=true;worldGroup.add(plaza);
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2;if(Math.cos(a)>0.45)continue; // mountain ring, south open to sea
   const mt=new THREE.Mesh(new THREE.ConeGeometry(34+rnd()*22,42+rnd()*30,6),
    new THREE.MeshStandardMaterial({color:0x7d8b96,roughness:1,flatShading:true}));
   mt.position.set(Math.sin(a)*265,16,Math.cos(a)*265);mt.userData.always=true;worldGroup.add(mt);
   const cap=new THREE.Mesh(new THREE.ConeGeometry(mt.geometry.parameters.radius*0.38,
    mt.geometry.parameters.height*0.36,6),
    new THREE.MeshStandardMaterial({color:0xf4f8fc,roughness:0.65,flatShading:true}));
   cap.position.set(mt.position.x,16+mt.geometry.parameters.height*0.32,mt.position.z);
   cap.userData.always=true;worldGroup.add(cap);}
  label('🏙 CITY',-95,-95);label('🏡 SUBURB',95,-95);label('🏰 FANTASY',-95,95);
  label('🌲 NATURE',95,95);label('⚓ HARBOUR',0,205);label('⭐ PLAZA',0,-30);
  const jobs=[];const job=(entry,x,z,rot=0,scale=1)=>jobs.push({entry,x,z,rot,scale});
  const city=pool('Buildings',['city-kit-commercial','city-kit-industrial']);
  for(let gx=-156;gx<=-36;gx+=24)for(let gz=-156;gz<=-36;gz+=24)
   if(rnd()>0.18)job(pick(city),gx+rnd()*4-2,gz+rnd()*4-2,rnd()>0.5?0:Math.PI/2,0.85+rnd()*0.5);
  const suburb=pool('Buildings',['city-kit-suburban']),trees=pool('Nature');
  for(let gx=36;gx<=156;gx+=20)for(let gz=-156;gz<=-36;gz+=20){
   job(pick(suburb),gx,gz,rnd()>0.5?0:Math.PI,0.9+rnd()*0.3);
   if(rnd()>0.45)job(pick(trees),gx+7,gz+6,rnd()*6.28,0.7+rnd()*0.6);}
  const fantasy=[...pool('Buildings',['hexagon-kit']),...pool('Structures',['castle-kit','fantasy-town-kit'])];
  for(let gx=-156;gx<=-36;gx+=22)for(let gz=36;gz<=156;gz+=22)
   if(rnd()>0.15)job(pick(fantasy),gx+rnd()*4-2,gz+rnd()*4-2,rnd()*6.28,0.85+rnd()*0.45);
  for(let i=0;i<130;i++)job(pick(trees),36+rnd()*124,36+rnd()*124,rnd()*6.28,0.7+rnd()*0.9);
  const animals=pool('Animals'),chars=pool('Characters',['mini-characters','blocky-characters']);
  for(let i=0;i<46;i++)job(pick(animals),36+rnd()*124,36+rnd()*124,rnd()*6.28,0.8+rnd()*0.7);
  for(let i=0;i<70;i++){const d=pick([[-95,-95],[95,-95],[-95,95],[95,95],[0,0]]);
   job(pick(chars),d[0]+rnd()*90-45,d[1]+rnd()*90-45,rnd()*6.28,1);}
  for(let i=0;i<26;i++)job(pick(animals),(rnd()-0.5)*300,(rnd()-0.5)*300,rnd()*6.28,0.9);
  const cars=pool('Vehicles',['car-kit']);
  for(let i=0;i<30;i++){const along=-240+i*16+rnd()*6;
   if(i%2)job(pick(cars),along,4.2,Math.PI/2,1);else job(pick(cars),-4.2,along,0,1);}
  const boats=pool('Vehicles',['watercraft-kit']);
  for(let i=0;i<16;i++)job(pick(boats),-220+i*29+rnd()*8,234+rnd()*16,Math.PI/2+(rnd()-0.5)*0.4,0.9+rnd()*0.5);
  const trains=pool('Vehicles',['train-kit']);
  for(let i=0;i<5;i++)job(pick(trains),-120+i*34,-176,Math.PI/2,1);
  const objects=pool('Objects');
  for(let i=0;i<36;i++){const a=rnd()*6.28,r=9+rnd()*9;
   job(pick(objects),Math.sin(a)*r,Math.cos(a)*r,rnd()*6.28,1);}
  const lamps=CC0_LIBRARY.filter(e=>e.file.includes('light-curved')||e.pack==='fantasy-town-kit'&&e.label==='Lantern');
  for(let d=-240;d<=240;d+=40){if(lamps.length){job(pick(lamps),9,d,0,1.4);job(pick(lamps),d,9,0,1.4);}}
  const dungeon=CC0_LIBRARY.filter(e=>e.pack.includes('dungeon')||e.pack.includes('cave'));
  for(let i=0;i<14;i++)job(pick(dungeon),-125+(i%5)*14,112+Math.floor(i/5)*14,(i%4)*Math.PI/2,1.15);
  for(let i=jobs.length-1;i>=0;i--){const j=jobs[i];
   const inLake=((j.x-150)/31)**2+((j.z-120)/22)**2<1;
   const nearRiver=[[150,124],[112,146],[64,158],[8,167],[-52,179],[-112,191]]
    .some(([rx,rz])=>Math.hypot(j.x-rx,j.z-rz)<11);
   if(inLake||nearRiver)jobs.splice(i,1);}
  const unique=[...new Map(jobs.map(j=>[j.entry.file,j.entry])).values()];
  worldUnique=unique.length;
  let done=0;const queue=[...unique];
  await Promise.all(Array.from({length:8},async()=>{
   while(queue.length){const e=queue.shift();
    try{await load(e);}catch(err){console.warn('CC0 load failed',e.file,err);}
    done++;if(done%12===0)onStatus('🌍 Open world loading models '+done+'/'+unique.length+'…');}}));
  for(const j of jobs){try{await place(j.entry,worldGroup,j.x,j.z,j.rot,j.scale);}catch(e){}}
  worldCount=jobs.length;worldBuilt=true;worldGroup.visible=true;
  onStatus('🌍 Huge open world ready — '+worldCount+' CC0 structures/characters/objects, '
   +worldUnique+' unique models, 520m map. View range slider culls far entities.');
  return{count:worldCount,unique:worldUnique};}
 function clearWorld(){worldGroup.visible=false;onStatus('Open world hidden (models stay cached).');}
 function applyViewRange(range,heroX=0){
  let visible=0,culled=0;
  for(const g of[worldGroup,addedGroup])for(const child of g.children){
   if(child.userData.always){child.visible=true;continue;}
   const d=Math.hypot(child.position.x-heroX,child.position.z);
   child.visible=d<=range;child.visible?visible++:culled++;}
  return{visible,culled};}
 return{addedGroup,worldGroup,add,place,clearAdded,buildWorld,clearWorld,applyViewRange,load,
  tick:dt=>mixers.forEach(m=>m.update(dt)),
  stats:()=>({added:addedCount,world:worldCount,unique:worldUnique,worldVisible:worldGroup.visible,cached:cache.size})};
}

/* AUTO-GÉNÉRÉ par tools/build.mjs — ne pas éditer à la main. */
window.EFFECT_MANIFEST = {
  "name": "ASSET BOOK",
  "version": "1.0.0",
  "generatedAt": "2026-12-22T00:12:41.407Z",
  "stage": {
    "width": 320,
    "height": 180
  },
  "stats": {
    "effects": 81,
    "categories": 12,
    "totalDuration": 105.06
  },
  "categories": [
    {
      "key": "combat",
      "label": "Combat",
      "color": "#ff6f5e",
      "blurb": "Coups d'épée, impacts, coups critiques"
    },
    {
      "key": "weapons",
      "label": "Armes",
      "color": "#d8b48a",
      "blurb": "Couteaux, shurikens, lances, marteaux, entailles en Z"
    },
    {
      "key": "fire",
      "label": "Feu",
      "color": "#ff9d3f",
      "blurb": "Boules de feu, explosions, braises"
    },
    {
      "key": "ice",
      "label": "Glace",
      "color": "#69d2ee",
      "blurb": "Éclats, nova de givre, pics de glace"
    },
    {
      "key": "lightning",
      "label": "Foudre",
      "color": "#b3a3ff",
      "blurb": "Éclairs, chaînes, arcs électriques"
    },
    {
      "key": "holy",
      "label": "Sacré",
      "color": "#f3d089",
      "blurb": "Soins, lumière divine, boucliers"
    },
    {
      "key": "dark",
      "label": "Ténèbres",
      "color": "#b06bff",
      "blurb": "Ombres, malédictions, drain de vie"
    },
    {
      "key": "nature",
      "label": "Nature",
      "color": "#8ad47e",
      "blurb": "Poison, feuilles, lianes"
    },
    {
      "key": "chaos",
      "label": "Chaos",
      "color": "#ff4d8d",
      "blurb": "Énergie instable, runes, explosions anarchiques"
    },
    {
      "key": "status",
      "label": "Status",
      "color": "#7fd7c4",
      "blurb": "Auras à trois états — début, loop, fin : stun, poison, brûlure, gel"
    },
    {
      "key": "legendary",
      "label": "Legendary",
      "color": "#ffcf6a",
      "blurb": "Armes de héros — katana, marteau d'orage, épée de feu, faux du vide"
    },
    {
      "key": "utility",
      "label": "Utilitaire",
      "color": "#a8b0c2",
      "blurb": "Ramassage, sauvegarde, validation de quête, interaction indisponible, apparition et disparition"
    }
  ],
  "effects": [
    {
      "id": "slash-arc",
      "name": "Slash Arc",
      "category": "combat",
      "tags": [
        "slash",
        "sword",
        "melee",
        "basic"
      ],
      "description": "Energy crescent sweeps across the screen in a downward arc. Basic sword slash: readable in one frame, hot, with sparks along the blade.",
      "descriptionFr": "Croissant d'énergie qui balaie l'écran dans un arc descendant. Le coup d'épée de base : lisible en une frame, chaud, avec des étincelles le long de la lame.",
      "duration": 0.45,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#ff7a2a",
        "secondary": "#ffe6c2"
      },
      "impact": {
        "times": [
          {
            "t": 0.34,
            "x": 0.5,
            "y": 0.4
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "slash",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/combat/slash-arc",
      "file": "assets/effects/2d/combat/slash-arc/slash-arc.js",
      "metaFile": "assets/effects/2d/combat/slash-arc/meta.json",
      "icon": "assets/icons/effects/slash-arc.png"
    },
    {
      "id": "slash-cross",
      "name": "Slash Cross",
      "category": "combat",
      "tags": [
        "slash",
        "sword",
        "combo",
        "x"
      ],
      "description": "Two blades cross in an X with a central impact. Perfect for a charged strike or dual-wield attack, with a flash at the crossing point.",
      "descriptionFr": "Deux lames se croisent en X avec un impact central. Parfait pour un coup chargé ou une attaque à deux armes, avec un flash au point de croisement.",
      "duration": 0.55,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#ff9a3c",
        "secondary": "#fff3d6"
      },
      "impact": {
        "times": [
          {
            "t": 0.3,
            "x": 0.5,
            "y": 0.47
          },
          {
            "t": 0.52,
            "x": 0.5,
            "y": 0.47
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "slash",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/combat/slash-cross",
      "file": "assets/effects/2d/combat/slash-cross/slash-cross.js",
      "metaFile": "assets/effects/2d/combat/slash-cross/meta.json",
      "icon": "assets/icons/effects/slash-cross.png"
    },
    {
      "id": "slash-triple",
      "name": "Triple Slash",
      "category": "combat",
      "tags": [
        "slash",
        "combo",
        "sword",
        "fast"
      ],
      "description": "Three rapid, fanning slashes, widening with each, featuring an icy white core. The three-hit combo, no downtime.",
      "descriptionFr": "Trois entailles rapides en éventail, de plus en plus larges, avec un cœur blanc glacé. Le combo à trois coups, sans temps mort.",
      "duration": 0.62,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#bfe9ff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.18,
            "x": 0.45,
            "y": 0.675
          },
          {
            "t": 0.38,
            "x": 0.52,
            "y": 0.53
          },
          {
            "t": 0.6,
            "x": 0.6,
            "y": 0.41
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "slash",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/combat/slash-triple",
      "file": "assets/effects/2d/combat/slash-triple/slash-triple.js",
      "metaFile": "assets/effects/2d/combat/slash-triple/meta.json",
      "icon": "assets/icons/effects/slash-triple.png"
    },
    {
      "id": "hit-impact",
      "name": "Hit Impact",
      "category": "combat",
      "tags": [
        "impact",
        "hit",
        "spark",
        "basic"
      ],
      "description": "Sharp, bright impact: white flash, shockwave ring, sparks, and small debris. The universal visual feedback for a hit.",
      "descriptionFr": "Impact sec et lumineux : flash blanc, anneau de choc, étincelles et petits débris. Le retour visuel universel quand une attaque touche.",
      "duration": 0.34,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#ffb347",
        "secondary": "#fff6d8"
      },
      "impact": {
        "times": [
          {
            "t": 0.04,
            "x": 0.5,
            "y": 0.46
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "impact",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/combat/hit-impact",
      "file": "assets/effects/2d/combat/hit-impact/hit-impact.js",
      "metaFile": "assets/effects/2d/combat/hit-impact/meta.json",
      "icon": "assets/icons/effects/hit-impact.png"
    },
    {
      "id": "crit-impact",
      "name": "Critical Impact",
      "category": "combat",
      "tags": [
        "impact",
        "crit",
        "damage",
        "flash"
      ],
      "description": "Critical hit: double shockwave rings, spinning golden star, burst of sparks and dust. Slower and wider than Hit Impact, to make the hit count.",
      "descriptionFr": "Le coup critique : double anneau de choc, étoile dorée qui tourne, gerbe d'étincelles et poussière. Plus lent et plus large que Hit Impact, pour marquer le coup.",
      "duration": 0.7,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#ffcf72",
        "secondary": "#ff6a4a"
      },
      "impact": {
        "times": [
          {
            "t": 0.05,
            "x": 0.5,
            "y": 0.47
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "impact",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/combat/crit-impact",
      "file": "assets/effects/2d/combat/crit-impact/crit-impact.js",
      "metaFile": "assets/effects/2d/combat/crit-impact/meta.json",
      "icon": "assets/icons/effects/crit-impact.png"
    },
    {
      "id": "parry-spark",
      "name": "Parry Spark",
      "category": "combat",
      "tags": [
        "parry",
        "block",
        "spark",
        "metal"
      ],
      "description": "A parry: burst of metallic sparks, crossed blade glints, and a small hot spot on contact. Sharp, crystalline, no smoke.",
      "descriptionFr": "Une parade : gerbe d'étincelles métalliques, reflets croisés des lames et petit point chaud au contact. Sec, cristallin, sans fumée.",
      "duration": 0.4,
      "blend": "lighter",
      "order": 6,
      "loopable": true,
      "colors": {
        "primary": "#ffe9b0",
        "secondary": "#dff2ff"
      },
      "impact": {
        "times": [
          {
            "t": 0.03,
            "x": 0.52,
            "y": 0.42
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "weapon",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/combat/parry-spark",
      "file": "assets/effects/2d/combat/parry-spark/parry-spark.js",
      "metaFile": "assets/effects/2d/combat/parry-spark/meta.json",
      "icon": "assets/icons/effects/parry-spark.png"
    },
    {
      "id": "sword-slash",
      "name": "Sword Slash",
      "category": "combat",
      "tags": [
        "sword",
        "slash",
        "physical"
      ],
      "description": "A diagonal sword slash: wide steel arc, white core, and a burst of sparks at the impact point.",
      "descriptionFr": "Un coup d'épée diagonal : large arc d'acier, cœur blanc et gerbe d'étincelles au point d'impact.",
      "duration": 0.62,
      "blend": "lighter",
      "order": 8,
      "loopable": true,
      "colors": {
        "primary": "#dfe9ff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.44,
            "x": 0.58,
            "y": 0.44
          }
        ],
        "count": 1,
        "spread": 12
      },
      "status": null,
      "sfx": "slash",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/combat/sword-slash",
      "file": "assets/effects/2d/combat/sword-slash/sword-slash.js",
      "metaFile": "assets/effects/2d/combat/sword-slash/meta.json",
      "icon": "assets/icons/sword-slash.png"
    },
    {
      "id": "sword-strike",
      "name": "Sword Strike",
      "category": "combat",
      "tags": [
        "sword",
        "strike",
        "thrust"
      ],
      "description": "A straight thrust: blade pierces the screen and strikes the center with a sharp flash.",
      "descriptionFr": "Une estocade droite : la lame traverse l'écran et frappe au centre avec un éclat net.",
      "duration": 0.52,
      "blend": "lighter",
      "order": 9,
      "loopable": true,
      "colors": {
        "primary": "#e6eefc",
        "secondary": "#ffe6b0"
      },
      "impact": {
        "times": [
          {
            "t": 0.3,
            "x": 0.58,
            "y": 0.5
          }
        ],
        "count": 1,
        "spread": 8
      },
      "status": null,
      "sfx": "weapon",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/combat/sword-strike",
      "file": "assets/effects/2d/combat/sword-strike/sword-strike.js",
      "metaFile": "assets/effects/2d/combat/sword-strike/meta.json",
      "icon": "assets/icons/sword-strike.png"
    },
    {
      "id": "dagger-throw",
      "name": "Dagger Throw",
      "category": "weapons",
      "tags": [
        "dagger",
        "knife",
        "throw",
        "weapon"
      ],
      "description": "Throwing knife spins across the screen, with a trail of phantom blades and a clean impact. The rogue's basic attack.",
      "descriptionFr": "Un couteau de lancer traverse l'écran en tournant, avec une traînée de lames fantômes et un impact net. La base des attaques de voleur.",
      "duration": 0.72,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#cfd8e6",
        "secondary": "#ffe6b0"
      },
      "impact": {
        "times": [
          {
            "t": 0.62,
            "x": 0.6,
            "y": 0.46
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "weapon",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/weapons/dagger-throw",
      "file": "assets/effects/2d/weapons/dagger-throw/dagger-throw.js",
      "metaFile": "assets/effects/2d/weapons/dagger-throw/meta.json",
      "icon": "assets/icons/dagger-throw.png"
    },
    {
      "id": "shuriken-throw",
      "name": "Shuriken Throw",
      "category": "weapons",
      "tags": [
        "shuriken",
        "ninja",
        "throw",
        "weapon"
      ],
      "description": "Shuriken spins across the screen, leaving a trail of phantom stars and a shower of sparks on impact. Ninja spirit.",
      "descriptionFr": "Un shuriken tournoie en travers de l'écran, laissant une traînée d'étoiles fantômes et une pluie d'étincelles à l'impact. Esprit ninja.",
      "duration": 0.78,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#bfe6f0",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.58,
            "x": 0.56,
            "y": 0.5
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "weapon",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/weapons/shuriken-throw",
      "file": "assets/effects/2d/weapons/shuriken-throw/shuriken-throw.js",
      "metaFile": "assets/effects/2d/weapons/shuriken-throw/meta.json",
      "icon": "assets/icons/effects/shuriken-throw.png"
    },
    {
      "id": "spear-thrust",
      "name": "Spear Thrust",
      "category": "weapons",
      "tags": [
        "spear",
        "lance",
        "thrust",
        "weapon"
      ],
      "description": "Spear thrusts across the screen with a sharp motion, wooden shaft and sparkling steel, with speed lines and tip impact. A thrusting attack.",
      "descriptionFr": "Une lance traverse l'écran d'un coup sec, hampe en bois et fer étincelant, avec lignes de vitesse et impact au bout. Attaque d'estoc.",
      "duration": 0.62,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#d8c0a0",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.4,
            "x": 0.52,
            "y": 0.5
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "weapon",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/weapons/spear-thrust",
      "file": "assets/effects/2d/weapons/spear-thrust/spear-thrust.js",
      "metaFile": "assets/effects/2d/weapons/spear-thrust/meta.json",
      "icon": "assets/icons/spear-thrust.png"
    },
    {
      "id": "hammer-slam",
      "name": "Hammer Slam",
      "category": "weapons",
      "tags": [
        "hammer",
        "slam",
        "ground",
        "weapon"
      ],
      "description": "Hammer slams the ground: swing arc, steel head, crushed shockwave, dust, and debris. For heavy, rhythm-breaking hits.",
      "descriptionFr": "Un marteau s'abat au sol : arc de swing, tête d'acier, onde de choc écrasée, poussière et débris. Pour les coups lourds qui cassent le rythme.",
      "duration": 0.9,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#d0d8e4",
        "secondary": "#ffb45a"
      },
      "impact": {
        "times": [
          {
            "t": 0.5,
            "x": 0.65,
            "y": 0.75
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "impact",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/weapons/hammer-slam",
      "file": "assets/effects/2d/weapons/hammer-slam/hammer-slam.js",
      "metaFile": "assets/effects/2d/weapons/hammer-slam/meta.json",
      "icon": "assets/icons/hammer-slam.png"
    },
    {
      "id": "z-slash",
      "name": "Z Slash",
      "category": "weapons",
      "tags": [
        "slash",
        "z",
        "combo",
        "sword"
      ],
      "description": "Three slashes forming a Z: top, diagonal, bottom. Each slash has its own timing, with sparks at the angles and a final flash. The signature combo.",
      "descriptionFr": "Trois entailles qui dessinent un Z : haut, diagonale, bas. Chaque trait a son propre timing, avec étincelles aux angles et flash final. Le combo signature.",
      "duration": 0.72,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#bfe9ff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.3,
            "x": 0.5,
            "y": 0.25
          },
          {
            "t": 0.48,
            "x": 0.515,
            "y": 0.5
          },
          {
            "t": 0.62,
            "x": 0.52,
            "y": 0.75
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "slash",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/weapons/z-slash",
      "file": "assets/effects/2d/weapons/z-slash/z-slash.js",
      "metaFile": "assets/effects/2d/weapons/z-slash/meta.json",
      "icon": "assets/icons/effects/z-slash.png"
    },
    {
      "id": "axe-cleave",
      "name": "Axe Cleave",
      "category": "weapons",
      "tags": [
        "axe",
        "cleave",
        "heavy",
        "weapon"
      ],
      "description": "Axe cleaves in a wide arc, curved blade and wooden handle, with shards and shockwave on impact. The barbarian's heavy hit.",
      "descriptionFr": "Une hache s'abat dans un grand arc, lame courbe et manche de bois, avec éclats et onde de choc au point d'impact. Le coup lourd du barbare.",
      "duration": 0.8,
      "blend": "lighter",
      "order": 6,
      "loopable": true,
      "colors": {
        "primary": "#c8d2de",
        "secondary": "#ffb45a"
      },
      "impact": {
        "times": [
          {
            "t": 0.46,
            "x": 0.9,
            "y": 0.64
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "weapon",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/weapons/axe-cleave",
      "file": "assets/effects/2d/weapons/axe-cleave/axe-cleave.js",
      "metaFile": "assets/effects/2d/weapons/axe-cleave/meta.json",
      "icon": "assets/icons/axe-cleave.png"
    },
    {
      "id": "bow-shot",
      "name": "Bow Shot",
      "category": "weapons",
      "tags": [
        "bow",
        "arrow",
        "ranged"
      ],
      "description": "Bowstring draws, arrow fires and embeds in target with a wooden flash.",
      "descriptionFr": "Un arc se bande, la flèche part et se fiche dans la cible avec un éclat de bois.",
      "duration": 0.78,
      "blend": "lighter",
      "order": 7,
      "loopable": true,
      "colors": {
        "primary": "#d8b47a",
        "secondary": "#ffe6b0"
      },
      "impact": {
        "times": [
          {
            "t": 0.5,
            "x": 0.62,
            "y": 0.46
          }
        ],
        "count": 1,
        "spread": 6
      },
      "status": null,
      "sfx": "weapon",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/weapons/bow-shot",
      "file": "assets/effects/2d/weapons/bow-shot/bow-shot.js",
      "metaFile": "assets/effects/2d/weapons/bow-shot/meta.json",
      "icon": "assets/icons/bow-shot.png"
    },
    {
      "id": "fire-impact",
      "name": "Fire Impact",
      "category": "fire",
      "tags": [
        "fire",
        "impact",
        "explosion",
        "spell"
      ],
      "description": "Fireball impacts target: white flash, orange core, flame tongues, embers, and warm smoke. The basic fire attack impact.",
      "descriptionFr": "Une boule de feu qui percute sa cible : flash blanc, cœur orange, langues de flammes, braises et fumée tiède. L'impact d'attaque feu de base.",
      "duration": 0.75,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#ff6a1a",
        "secondary": "#ffd27a"
      },
      "impact": {
        "times": [
          {
            "t": 0.06,
            "x": 0.5,
            "y": 0.56
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "fire",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/fire/fire-impact",
      "file": "assets/effects/2d/fire/fire-impact/fire-impact.js",
      "metaFile": "assets/effects/2d/fire/fire-impact/meta.json",
      "icon": "assets/icons/effects/fire-impact.png"
    },
    {
      "id": "fireball-cast",
      "name": "Fireball Cast",
      "category": "fire",
      "tags": [
        "fire",
        "cast",
        "projectile",
        "charge"
      ],
      "description": "Casting: fire orb forms and grows, flame tongues swirl around it, then the ball launches with an ember trail.",
      "descriptionFr": "Incantation : une orbe de feu se forme et grossit, des langues de flamme tournent autour, puis la boule part vers l'adversaire en laissant une traînée de braises.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#ff8a2e",
        "secondary": "#ffe0a0"
      },
      "impact": {
        "times": [
          {
            "t": 0.63,
            "x": 0.92,
            "y": 0.33
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "fire",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/fire/fireball-cast",
      "file": "assets/effects/2d/fire/fireball-cast/fireball-cast.js",
      "metaFile": "assets/effects/2d/fire/fireball-cast/meta.json",
      "icon": "assets/icons/effects/fireball-cast.png"
    },
    {
      "id": "flame-ring",
      "name": "Flame Ring",
      "category": "fire",
      "tags": [
        "fire",
        "aoe",
        "ring",
        "ground"
      ],
      "description": "Ring of flames expands on the ground, in a squashed perspective. Perfect for an AOE or ground-based area spell.",
      "descriptionFr": "Un anneau de flammes qui s'étend au sol, en perspective écrasée. Parfait pour une attaque de zone ou un sort de zone au sol.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#ff6a1a",
        "secondary": "#ffcf6e"
      },
      "impact": {
        "times": [
          {
            "t": 0.3,
            "x": 0.5,
            "y": 0.66
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "fire",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/fire/flame-ring",
      "file": "assets/effects/2d/fire/flame-ring/flame-ring.js",
      "metaFile": "assets/effects/2d/fire/flame-ring/meta.json",
      "icon": "assets/icons/effects/flame-ring.png"
    },
    {
      "id": "explosion",
      "name": "Explosion",
      "category": "fire",
      "tags": [
        "explosion",
        "fire",
        "shockwave",
        "aoe"
      ],
      "description": "Large explosion: flash, multi-layered fireball, triple shockwave, projected embers, rising smoke, and debris. The big screen-clearing spell.",
      "descriptionFr": "Grosse explosion : flash, boule de feu multicouche, triple onde de choc, braises projetées, fumée qui monte et débris. Le gros sort qui nettoie l'écran.",
      "duration": 1.2,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#ff5a14",
        "secondary": "#ffd27a"
      },
      "impact": {
        "times": [
          {
            "t": 0.04,
            "x": 0.5,
            "y": 0.55
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "fire",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/fire/explosion",
      "file": "assets/effects/2d/fire/explosion/explosion.js",
      "metaFile": "assets/effects/2d/fire/explosion/meta.json",
      "icon": "assets/icons/effects/explosion.png"
    },
    {
      "id": "ember-storm",
      "name": "Ember Storm",
      "category": "fire",
      "tags": [
        "fire",
        "ambient",
        "embers",
        "loop"
      ],
      "description": "Upward ember rain, continuous loop. Ambient background for a fiery zone, forge, or volcanic setting – no flash or impact.",
      "descriptionFr": "Pluie de braises montantes, en boucle continue. Un fond d'ambiance pour une zone en feu, une forge ou un décor volcanique — sans flash ni impact.",
      "duration": 2.4,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#ff6a22",
        "secondary": "#ffb45a"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "ambient",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/fire/ember-storm",
      "file": "assets/effects/2d/fire/ember-storm/ember-storm.js",
      "metaFile": "assets/effects/2d/fire/ember-storm/meta.json",
      "icon": "assets/icons/effects/ember-storm.png"
    },
    {
      "id": "fireball",
      "name": "Fireball",
      "category": "fire",
      "tags": [
        "fire",
        "projectile",
        "spell"
      ],
      "description": "Fireball streaks towards target, ember trail, then orange explosion on impact.",
      "descriptionFr": "Une boule de feu file vers la cible, traînée de braises puis explosion orange au point d'impact.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 6,
      "loopable": true,
      "colors": {
        "primary": "#ff9a3c",
        "secondary": "#ffe6b0"
      },
      "impact": {
        "times": [
          {
            "t": 0.52,
            "x": 0.62,
            "y": 0.45
          }
        ],
        "count": 1,
        "spread": 10
      },
      "status": null,
      "sfx": "fire",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/fire/fireball",
      "file": "assets/effects/2d/fire/fireball/fireball.js",
      "metaFile": "assets/effects/2d/fire/fireball/meta.json",
      "icon": "assets/icons/fireball.png"
    },
    {
      "id": "phoenix-mend",
      "name": "Phoenix Mend",
      "category": "fire",
      "tags": [
        "fire",
        "heal",
        "support",
        "phoenix"
      ],
      "description": "A fire heal: warm embers spiral upward around the target, soft flame feathers and a golden pulse. Mending by controlled flame.",
      "descriptionFr": "Un soin de feu : des braises chaudes montent en spirale autour de la cible, accompagnées de plumes de flamme et d'une pulsation dorée. Le feu maîtrisé devient guérisseur.",
      "duration": 1.25,
      "blend": "lighter",
      "order": 6,
      "loopable": true,
      "colors": {
        "primary": "#ff9a3c",
        "secondary": "#ffe6b0"
      },
      "impact": {
        "times": [
          {
            "t": 0.45,
            "x": 0.5,
            "y": 0.72
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "heal",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/fire/phoenix-mend",
      "file": "assets/effects/2d/fire/phoenix-mend/phoenix-mend.js",
      "metaFile": "assets/effects/2d/fire/phoenix-mend/meta.json",
      "icon": "assets/icons/effects/phoenix-mend.png"
    },
    {
      "id": "meteor",
      "name": "Meteor",
      "category": "fire",
      "tags": [
        "fire",
        "meteor",
        "aoe",
        "falling"
      ],
      "description": "Fiery meteor falls from the sky and explodes on impact: fire trail, shockwave, and embers.",
      "descriptionFr": "Un météore enflammé tombe du ciel et explose au sol : traînée de feu, onde de choc et braises.",
      "duration": 1.3,
      "blend": "lighter",
      "order": 7,
      "loopable": true,
      "colors": {
        "primary": "#ff8a3c",
        "secondary": "#ffe0a0"
      },
      "impact": {
        "times": [
          {
            "t": 0.58,
            "x": 0.55,
            "y": 0.62
          }
        ],
        "count": 1,
        "spread": 18
      },
      "status": null,
      "sfx": "fire",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/fire/meteor",
      "file": "assets/effects/2d/fire/meteor/meteor.js",
      "metaFile": "assets/effects/2d/fire/meteor/meta.json",
      "icon": "assets/icons/meteor.png"
    },
    {
      "id": "ice-shard-impact",
      "name": "Ice Shard Impact",
      "category": "ice",
      "tags": [
        "ice",
        "impact",
        "shard",
        "spell"
      ],
      "description": "Ice projectile shatters: triangular shards projected, frost dust, cracks, and cyan flash. Shards spin away from each other.",
      "descriptionFr": "Un projectile de glace qui éclate : éclats triangulaires projetés, poussière de givre, fissures et flash cyan. Les éclats tournent sur eux-mêmes en s'éloignant.",
      "duration": 0.7,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#6fd6f0",
        "secondary": "#e8fbff"
      },
      "impact": {
        "times": [
          {
            "t": 0.04,
            "x": 0.5,
            "y": 0.48
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "ice",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/ice/ice-shard-impact",
      "file": "assets/effects/2d/ice/ice-shard-impact/ice-shard-impact.js",
      "metaFile": "assets/effects/2d/ice/ice-shard-impact/meta.json",
      "icon": "assets/icons/effects/ice-shard-impact.png"
    },
    {
      "id": "frost-nova",
      "name": "Frost Nova",
      "category": "ice",
      "tags": [
        "ice",
        "aoe",
        "nova",
        "ground"
      ],
      "description": "Ground frost nova: expanding ring, ice crystals growing on the perimeter, fine snow, and blue-white flash. A readable AOE attack.",
      "descriptionFr": "Nova de givre au sol : anneau qui s'étend, cristaux de glace qui poussent sur le pourtour, neige fine et flash bleu-blanc. Une attaque de zone lisible.",
      "duration": 1,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#8fdcff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.32,
            "x": 0.5,
            "y": 0.62
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "ice",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/ice/frost-nova",
      "file": "assets/effects/2d/ice/frost-nova/frost-nova.js",
      "metaFile": "assets/effects/2d/ice/frost-nova/meta.json",
      "icon": "assets/icons/frost-nova.png"
    },
    {
      "id": "ice-spikes",
      "name": "Ice Spikes",
      "category": "ice",
      "tags": [
        "ice",
        "ground",
        "eruption",
        "spell"
      ],
      "description": "Ice spikes erupt from the ground in series, smallest to largest, with frost dust at the base. A ground AOE spell, side perspective.",
      "descriptionFr": "Des pics de glace jaillissent du sol en série, du plus petit au plus grand, avec de la poussière de givre à la base. Un sort de zone au sol, en perspective latérale.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#7fd6f4",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.15,
            "x": 0.16,
            "y": 0.82
          },
          {
            "t": 0.2,
            "x": 0.28,
            "y": 0.82
          },
          {
            "t": 0.25,
            "x": 0.4,
            "y": 0.82
          },
          {
            "t": 0.31,
            "x": 0.53,
            "y": 0.82
          },
          {
            "t": 0.36,
            "x": 0.65,
            "y": 0.82
          },
          {
            "t": 0.41,
            "x": 0.78,
            "y": 0.82
          },
          {
            "t": 0.47,
            "x": 0.88,
            "y": 0.82
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "ice",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/ice/ice-spikes",
      "file": "assets/effects/2d/ice/ice-spikes/ice-spikes.js",
      "metaFile": "assets/effects/2d/ice/ice-spikes/meta.json",
      "icon": "assets/icons/effects/ice-spikes.png"
    },
    {
      "id": "frost-mist",
      "name": "Frost Mist",
      "category": "ice",
      "tags": [
        "ice",
        "ambient",
        "mist",
        "snow"
      ],
      "description": "Frost mist loop: drifting fog layers, fine falling and sparkling snow. A frozen dungeon ambiance, no impact.",
      "descriptionFr": "Brume glacée en boucle : nappes de brouillard qui dérivent, neige fine qui tombe et scintillements. Une ambiance de donjon gelé, sans impact.",
      "duration": 2.6,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#9fdcf2",
        "secondary": "#e8fbff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "ambient",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/ice/frost-mist",
      "file": "assets/effects/2d/ice/frost-mist/frost-mist.js",
      "metaFile": "assets/effects/2d/ice/frost-mist/meta.json",
      "icon": "assets/icons/effects/frost-mist.png"
    },
    {
      "id": "ice-shard",
      "name": "Ice Shard",
      "category": "ice",
      "tags": [
        "ice",
        "shard",
        "projectile"
      ],
      "description": "Ice shard spins towards target and shatters into slivers on impact.",
      "descriptionFr": "Un éclat de glace tournoie vers la cible et se brise en esquilles au point d'impact.",
      "duration": 0.85,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#9fe4ff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.46,
            "x": 0.62,
            "y": 0.44
          }
        ],
        "count": 1,
        "spread": 10
      },
      "status": null,
      "sfx": "ice",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/ice/ice-shard",
      "file": "assets/effects/2d/ice/ice-shard/ice-shard.js",
      "metaFile": "assets/effects/2d/ice/ice-shard/meta.json",
      "icon": "assets/icons/ice-shard.png"
    },
    {
      "id": "lightning-strike",
      "name": "Lightning Strike",
      "category": "lightning",
      "tags": [
        "lightning",
        "strike",
        "thunder",
        "spell"
      ],
      "description": "Lightning strikes from top of screen, branched, with ground impact: flash, electric ring, sparks, and afterimage. The signature lightning spell.",
      "descriptionFr": "Un éclair tombe du haut de l'écran, ramifié, avec un impact au sol : flash, anneau électrique, étincelles et rémanence. Le sort foudre signature.",
      "duration": 0.7,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#a08bff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.04,
            "x": 0.52,
            "y": 0.74
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "thunder",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/lightning/lightning-strike",
      "file": "assets/effects/2d/lightning/lightning-strike/lightning-strike.js",
      "metaFile": "assets/effects/2d/lightning/lightning-strike/meta.json",
      "icon": "assets/icons/effects/lightning-strike.png"
    },
    {
      "id": "chain-lightning",
      "name": "Chain Lightning",
      "category": "lightning",
      "tags": [
        "lightning",
        "chain",
        "multi",
        "spell"
      ],
      "description": "Lightning bounces from target to target: jagged arcs between four points, flash on each impact, sparks. For multi-target spells.",
      "descriptionFr": "La foudre rebondit de cible en cible : arcs dentelés entre quatre points, flash à chaque impact, étincelles. Pour les sorts à cibles multiples.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#a58cff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.12,
            "x": 0.18,
            "y": 0.32
          },
          {
            "t": 0.26,
            "x": 0.44,
            "y": 0.68
          },
          {
            "t": 0.4,
            "x": 0.66,
            "y": 0.28
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "thunder",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/lightning/chain-lightning",
      "file": "assets/effects/2d/lightning/chain-lightning/chain-lightning.js",
      "metaFile": "assets/effects/2d/lightning/chain-lightning/meta.json",
      "icon": "assets/icons/chain-lightning.png"
    },
    {
      "id": "spark-nova",
      "name": "Spark Nova",
      "category": "lightning",
      "tags": [
        "lightning",
        "nova",
        "aoe",
        "arc"
      ],
      "description": "Radial discharge: burst of electric arcs erupts from the center in all directions, with a flash and a ring. An instant electric burst.",
      "descriptionFr": "Décharge radiale : une gerbe d'arcs électriques jaillit du centre dans toutes les directions, avec un flash et un anneau. Un burst électrique instantané.",
      "duration": 0.7,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#9b7dff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.05,
            "x": 0.5,
            "y": 0.5
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "thunder",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/lightning/spark-nova",
      "file": "assets/effects/2d/lightning/spark-nova/spark-nova.js",
      "metaFile": "assets/effects/2d/lightning/spark-nova/meta.json",
      "icon": "assets/icons/effects/spark-nova.png"
    },
    {
      "id": "lightning",
      "name": "Lightning",
      "category": "lightning",
      "tags": [
        "lightning",
        "bolt",
        "strike"
      ],
      "description": "Vertical lightning bolt strikes, with branching, white flash, and ground shockwave.",
      "descriptionFr": "Un éclair vertical s'abat, avec branches ramifiées, flash blanc et onde au sol.",
      "duration": 0.8,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#b9c6ff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.3,
            "x": 0.55,
            "y": 0.7
          }
        ],
        "count": 1,
        "spread": 14
      },
      "status": null,
      "sfx": "thunder",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/lightning/lightning",
      "file": "assets/effects/2d/lightning/lightning/lightning.js",
      "metaFile": "assets/effects/2d/lightning/lightning/meta.json",
      "icon": "assets/icons/lightning.png"
    },
    {
      "id": "static-field",
      "name": "Static Field",
      "category": "lightning",
      "tags": [
        "lightning",
        "aura",
        "loop",
        "ambient"
      ],
      "description": "Static field loop around a character: small rotating arcs, light pulses, and crackles. An electric buff aura or charged shield.",
      "descriptionFr": "Champ statique en boucle autour d'un personnage : petits arcs qui tournent, pulses lumineux et crépitements. Une aura de buff électrique ou un bouclier chargé.",
      "duration": 1.6,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#9d86ff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "ambient",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/lightning/static-field",
      "file": "assets/effects/2d/lightning/static-field/static-field.js",
      "metaFile": "assets/effects/2d/lightning/static-field/meta.json",
      "icon": "assets/icons/effects/static-field.png"
    },
    {
      "id": "heal",
      "name": "Heal",
      "category": "holy",
      "tags": [
        "heal",
        "holy",
        "restore",
        "support"
      ],
      "description": "Heal: column of soft light, rising rings, green-gold particles, and small floating '+'. The classic healer spell, readable and soothing.",
      "descriptionFr": "Soin : colonne de lumière douce, anneaux qui montent, particules vert-doré et petits « + » flottants. Le classique du soigneur, lisible et apaisant.",
      "duration": 1.3,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#6fe08a",
        "secondary": "#ffe9a8"
      },
      "impact": {
        "times": [
          {
            "t": 0.4,
            "x": 0.5,
            "y": 0.82
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/holy/heal",
      "file": "assets/effects/2d/holy/heal/heal.js",
      "metaFile": "assets/effects/2d/holy/heal/meta.json",
      "icon": "assets/icons/heal.png"
    },
    {
      "id": "holy-light",
      "name": "Holy Light",
      "category": "holy",
      "tags": [
        "holy",
        "beam",
        "light",
        "divine"
      ],
      "description": "Column of divine light descends from the sky, with side rays, illuminating ground, and rising golden dust. For an AOE heal or judgment.",
      "descriptionFr": "Colonne de lumière divine qui descend du ciel, avec rayons latéraux, sol qui s'illumine et poussière dorée qui monte. Pour un soin de zone ou un jugement.",
      "duration": 1.15,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#ffe6a8",
        "secondary": "#fffdf0"
      },
      "impact": {
        "times": [
          {
            "t": 0.15,
            "x": 0.5,
            "y": 0.84
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/holy/holy-light",
      "file": "assets/effects/2d/holy/holy-light/holy-light.js",
      "metaFile": "assets/effects/2d/holy/holy-light/meta.json",
      "icon": "assets/icons/holy-light.png"
    },
    {
      "id": "smite",
      "name": "Smite",
      "category": "holy",
      "tags": [
        "holy",
        "offensive",
        "bolt",
        "spell"
      ],
      "description": "A lance of golden light strikes the target from above: flash, shock ring and a cross-shaped flare. The basic holy attack.",
      "descriptionFr": "Une lance de lumière dorée frappe la cible d'en haut : flash, onde de choc et éclat en forme de croix. L'attaque sacrée de base.",
      "duration": 0.9,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#ffe6a8",
        "secondary": "#fffdf0"
      },
      "impact": {
        "times": [
          {
            "t": 0.3,
            "x": 0.54,
            "y": 0.56
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/holy/smite",
      "file": "assets/effects/2d/holy/smite/smite.js",
      "metaFile": "assets/effects/2d/holy/smite/meta.json",
      "icon": "assets/icons/effects/smite.png"
    },
    {
      "id": "divine-smite",
      "name": "Divine Smite",
      "category": "holy",
      "tags": [
        "holy",
        "smite",
        "divine",
        "hammer"
      ],
      "description": "Golden hammer of light descends from the sky, followed by a radiant pillar and holy shards.",
      "descriptionFr": "Un marteau de lumière dorée s'abat du ciel, suivi d'un pilier radiant et d'éclats sacrés.",
      "duration": 1.1,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#ffd98a",
        "secondary": "#fff6d8"
      },
      "impact": {
        "times": [
          {
            "t": 0.55,
            "x": 0.5,
            "y": 0.6
          }
        ],
        "count": 1,
        "spread": 16
      },
      "status": null,
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/holy/divine-smite",
      "file": "assets/effects/2d/holy/divine-smite/divine-smite.js",
      "metaFile": "assets/effects/2d/holy/divine-smite/meta.json",
      "icon": "assets/icons/divine-smite.png"
    },
    {
      "id": "holy-nova",
      "name": "Holy Nova",
      "category": "holy",
      "tags": [
        "holy",
        "offensive",
        "nova",
        "aoe"
      ],
      "description": "A burst of sacred light expands around the caster: bright ring, radiant spokes and rising motes. Offensive AoE or consecration.",
      "descriptionFr": "Une explosion de lumière sacrée se propage autour du lanceur : anneau brillant, rayons et particules ascendantes. Pour une attaque de zone ou une consécration.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#ffd27a",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.16,
            "x": 0.5,
            "y": 0.55
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/holy/holy-nova",
      "file": "assets/effects/2d/holy/holy-nova/holy-nova.js",
      "metaFile": "assets/effects/2d/holy/holy-nova/meta.json",
      "icon": "assets/icons/effects/holy-nova.png"
    },
    {
      "id": "barrier",
      "name": "Barrier",
      "category": "holy",
      "tags": [
        "barrier",
        "shield",
        "magic",
        "defence"
      ],
      "description": "Translucent protective dome deploys around target, shimmering with runes.",
      "descriptionFr": "Un dôme de protection translucide se déploie autour de la cible, scintillant de runes.",
      "duration": 1.5,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#8fd6ff",
        "secondary": "#e6ffe0"
      },
      "impact": {
        "times": [
          {
            "t": 0.35,
            "x": 0.5,
            "y": 0.55
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/holy/barrier",
      "file": "assets/effects/2d/holy/barrier/barrier.js",
      "metaFile": "assets/effects/2d/holy/barrier/meta.json",
      "icon": "assets/icons/barrier.png"
    },
    {
      "id": "divine-judgment",
      "name": "Divine Judgment",
      "category": "holy",
      "tags": [
        "holy",
        "offensive",
        "beam",
        "ultimate"
      ],
      "description": "A pillar of judgment slams down on a rune circle, pulsing twice. Big holy damage with a ground seal and rising light.",
      "descriptionFr": "Un pilier de jugement s'abat sur un cercle de runes et pulse deux fois. De lourds dégâts sacrés, un sceau au sol et une lumière qui s'élève.",
      "duration": 1.2,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#ffe0a0",
        "secondary": "#fffdf0"
      },
      "impact": {
        "times": [
          {
            "t": 0.32,
            "x": 0.5,
            "y": 0.8
          },
          {
            "t": 0.62,
            "x": 0.5,
            "y": 0.8
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/holy/divine-judgment",
      "file": "assets/effects/2d/holy/divine-judgment/divine-judgment.js",
      "metaFile": "assets/effects/2d/holy/divine-judgment/meta.json",
      "icon": "assets/icons/effects/divine-judgment.png"
    },
    {
      "id": "shadow-bolt",
      "name": "Shadow Bolt",
      "category": "dark",
      "tags": [
        "dark",
        "shadow",
        "projectile",
        "spell"
      ],
      "description": "Shadow bolt streaks towards the target, undulating, with a trail of purple wisps and a dark impact flash. The basic dark projectile.",
      "descriptionFr": "Un trait d'ombre file vers la cible en ondulant, avec une traînée de volutes violettes et un éclat sombre à l'impact. Le projectile de base des ténèbres.",
      "duration": 0.78,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#8a4bff",
        "secondary": "#e0c8ff"
      },
      "impact": {
        "times": [
          {
            "t": 0.55,
            "x": 0.68,
            "y": 0.45
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "dark",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/dark/shadow-bolt",
      "file": "assets/effects/2d/dark/shadow-bolt/shadow-bolt.js",
      "metaFile": "assets/effects/2d/dark/shadow-bolt/meta.json",
      "icon": "assets/icons/shadow-bolt.png"
    },
    {
      "id": "curse-mark",
      "name": "Curse Mark",
      "category": "dark",
      "tags": [
        "dark",
        "curse",
        "rune",
        "aoe"
      ],
      "description": "Runic circle draws on the ground, pulses, then projects shadow spikes. Perfect for a placed curse or an AOE debuff.",
      "descriptionFr": "Un cercle runique se dessine au sol, pulse, puis projette des pointes d'ombre. Parfait pour une malédiction posée ou un debuff de zone.",
      "duration": 1.2,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#a04bff",
        "secondary": "#ffb0d0"
      },
      "impact": {
        "times": [
          {
            "t": 0.55,
            "x": 0.5,
            "y": 0.7
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "dark",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/dark/curse-mark",
      "file": "assets/effects/2d/dark/curse-mark/curse-mark.js",
      "metaFile": "assets/effects/2d/dark/curse-mark/meta.json",
      "icon": "assets/icons/effects/curse-mark.png"
    },
    {
      "id": "drain-life",
      "name": "Drain Life",
      "category": "dark",
      "tags": [
        "dark",
        "vampiric",
        "drain",
        "lifesteal"
      ],
      "description": "Life drain: wisps of life are ripped from the target and flow to the caster, with a pulsing red aura and two jolts. The spell that heals by hurting.",
      "descriptionFr": "Vampirisme : des volutes de vie sont arrachées à la cible et remontent vers le lanceur, avec une aura rouge qui pulse et deux à-coups. Le sort qui soigne en blessant.",
      "duration": 1.25,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#c0306a",
        "secondary": "#ff9ac0"
      },
      "impact": {
        "times": [
          {
            "t": 0.35,
            "x": 0.74,
            "y": 0.42
          },
          {
            "t": 0.65,
            "x": 0.74,
            "y": 0.42
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "dark",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/dark/drain-life",
      "file": "assets/effects/2d/dark/drain-life/drain-life.js",
      "metaFile": "assets/effects/2d/dark/drain-life/meta.json",
      "icon": "assets/icons/effects/drain-life.png"
    },
    {
      "id": "void-collapse",
      "name": "Void Collapse",
      "category": "dark",
      "tags": [
        "dark",
        "void",
        "implosion",
        "ultimate"
      ],
      "description": "The void pulls everything in: particles converge on a dark core before an implosion sends out a violet shockwave. A slow-building ultimate spell.",
      "descriptionFr": "Le vide aspire tout : des particules convergent vers un noyau noir, puis laissent place à une implosion et à une onde violette. Un sort ultime qui monte lentement en puissance.",
      "duration": 1.15,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#7a3cff",
        "secondary": "#e8d8ff"
      },
      "impact": {
        "times": [
          {
            "t": 0.78,
            "x": 0.5,
            "y": 0.52
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "dark",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/dark/void-collapse",
      "file": "assets/effects/2d/dark/void-collapse/void-collapse.js",
      "metaFile": "assets/effects/2d/dark/void-collapse/meta.json",
      "icon": "assets/icons/effects/void-collapse.png"
    },
    {
      "id": "life-drain",
      "name": "Life Drain",
      "category": "dark",
      "tags": [
        "dark",
        "drain",
        "lifesteal",
        "beam"
      ],
      "description": "A shadowy link connects target to caster: life orbs flow up the beam.",
      "descriptionFr": "Un lien ténébreux relie la cible au lanceur : des orbes de vie remontent le long du rayon.",
      "duration": 1.4,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#c46ad8",
        "secondary": "#ff7a8a"
      },
      "impact": {
        "times": [
          {
            "t": 0.3,
            "x": 0.62,
            "y": 0.45
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "dark",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/dark/life-drain",
      "file": "assets/effects/2d/dark/life-drain/life-drain.js",
      "metaFile": "assets/effects/2d/dark/life-drain/meta.json",
      "icon": "assets/icons/life-drain.png"
    },
    {
      "id": "poison-bubble",
      "name": "Poison Bubble",
      "category": "nature",
      "tags": [
        "poison",
        "nature",
        "bubble",
        "aoe"
      ],
      "description": "Bubbling poison pool: green bubbles rise and pop, droplets, and acrid mist. The basic toxic AOE spell.",
      "descriptionFr": "Une flaque de poison qui bouillonne : bulles vertes qui montent et éclatent, gouttelettes et brume âcre. Le sort de zone toxique de base.",
      "duration": 1.05,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#7fd45a",
        "secondary": "#e0ffb0"
      },
      "impact": {
        "times": [
          {
            "t": 0.22,
            "x": 0.5,
            "y": 0.74
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "nature",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/nature/poison-bubble",
      "file": "assets/effects/2d/nature/poison-bubble/poison-bubble.js",
      "metaFile": "assets/effects/2d/nature/poison-bubble/meta.json",
      "icon": "assets/icons/effects/poison-bubble.png"
    },
    {
      "id": "leaf-swirl",
      "name": "Leaf Swirl",
      "category": "nature",
      "tags": [
        "nature",
        "leaves",
        "swirl",
        "spell"
      ],
      "description": "Spiral opening swirl of leaves, with green shards and light wind. Natural attack or wind buff, no violence.",
      "descriptionFr": "Un tourbillon de feuilles qui s'ouvre en spirale, avec des éclats verts et un vent léger. Attaque naturelle ou buff de vent, sans violence.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#8ad47e",
        "secondary": "#eaffc0"
      },
      "impact": {
        "times": [
          {
            "t": 0.42,
            "x": 0.5,
            "y": 0.54
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "nature",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/nature/leaf-swirl",
      "file": "assets/effects/2d/nature/leaf-swirl/leaf-swirl.js",
      "metaFile": "assets/effects/2d/nature/leaf-swirl/meta.json",
      "icon": "assets/icons/effects/leaf-swirl.png"
    },
    {
      "id": "vine-burst",
      "name": "Vine Burst",
      "category": "nature",
      "tags": [
        "nature",
        "vine",
        "root",
        "control"
      ],
      "description": "Vines erupt from the ground and rise, curving, with thorns, leaves, and dust. For a control spell or root attack.",
      "descriptionFr": "Des lianes jaillissent du sol et montent en se courbant, avec épines, feuilles et poussière. Pour un sort de contrôle ou une attaque de racines.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#5fbf5a",
        "secondary": "#d8ffb0"
      },
      "impact": {
        "times": [
          {
            "t": 0.18,
            "x": 0.16,
            "y": 0.86
          },
          {
            "t": 0.23,
            "x": 0.27,
            "y": 0.86
          },
          {
            "t": 0.28,
            "x": 0.39,
            "y": 0.86
          },
          {
            "t": 0.33,
            "x": 0.52,
            "y": 0.86
          },
          {
            "t": 0.38,
            "x": 0.64,
            "y": 0.86
          },
          {
            "t": 0.43,
            "x": 0.76,
            "y": 0.86
          },
          {
            "t": 0.48,
            "x": 0.87,
            "y": 0.86
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "nature",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/nature/vine-burst",
      "file": "assets/effects/2d/nature/vine-burst/vine-burst.js",
      "metaFile": "assets/effects/2d/nature/vine-burst/meta.json",
      "icon": "assets/icons/effects/vine-burst.png"
    },
    {
      "id": "thorn-whip",
      "name": "Thorn Whip",
      "category": "nature",
      "tags": [
        "nature",
        "thorn",
        "whip",
        "slash"
      ],
      "description": "Thorn whip sweeps across the screen: sharp green blade, thorns rising on the arc, and leaf shards on impact. A nature slash.",
      "descriptionFr": "Un fouet d'épines balaie l'écran : lame verte effilée, épines qui se dressent sur l'arc et éclats de feuilles à l'impact. Un slash nature.",
      "duration": 0.75,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#7fae4a",
        "secondary": "#e0ffb0"
      },
      "impact": {
        "times": [
          {
            "t": 0.42,
            "x": 0.6,
            "y": 0.37
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "nature",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/nature/thorn-whip",
      "file": "assets/effects/2d/nature/thorn-whip/thorn-whip.js",
      "metaFile": "assets/effects/2d/nature/thorn-whip/meta.json",
      "icon": "assets/icons/effects/thorn-whip.png"
    },
    {
      "id": "regrowth",
      "name": "Regrowth",
      "category": "nature",
      "tags": [
        "nature",
        "heal",
        "support",
        "leaves"
      ],
      "description": "A nature heal: leaves spiral up around the target, soft green rings bloom and golden motes drift. Restoration without violence.",
      "descriptionFr": "Un soin de la nature : des feuilles montent en spirale autour de la cible, des anneaux vert tendre s'épanouissent et des particules dorées dérivent. Une guérison tout en douceur.",
      "duration": 1.3,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#6fe08a",
        "secondary": "#eaffc0"
      },
      "impact": {
        "times": [
          {
            "t": 0.45,
            "x": 0.5,
            "y": 0.7
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "heal",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/nature/regrowth",
      "file": "assets/effects/2d/nature/regrowth/regrowth.js",
      "metaFile": "assets/effects/2d/nature/regrowth/meta.json",
      "icon": "assets/icons/effects/regrowth.png"
    },
    {
      "id": "tornado",
      "name": "Tornado",
      "category": "nature",
      "tags": [
        "wind",
        "storm",
        "aoe"
      ],
      "description": "Tornado spins on itself: wind streams, dust, and a tapering column to the ground.",
      "descriptionFr": "Une tornade tournoie sur elle-même : filets de vent, poussières et colonne qui s'effile vers le sol.",
      "duration": 1.8,
      "blend": "lighter",
      "order": 6,
      "loopable": true,
      "colors": {
        "primary": "#bcd9e4",
        "secondary": "#eafcff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "nature",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/nature/tornado",
      "file": "assets/effects/2d/nature/tornado/tornado.js",
      "metaFile": "assets/effects/2d/nature/tornado/meta.json",
      "icon": "assets/icons/tornado.png"
    },
    {
      "id": "earth-spike",
      "name": "Earth Spike",
      "category": "nature",
      "tags": [
        "earth",
        "stone",
        "spike",
        "aoe"
      ],
      "description": "Stone spikes erupt from the ground in three stages, with dust and rock shards.",
      "descriptionFr": "Des pointes de pierre jaillissent du sol en trois temps, avec poussière et éclats de roche.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 7,
      "loopable": true,
      "colors": {
        "primary": "#c9a06a",
        "secondary": "#ffe0a0"
      },
      "impact": {
        "times": [
          {
            "t": 0.26,
            "x": 0.5,
            "y": 0.62
          },
          {
            "t": 0.4,
            "x": 0.42,
            "y": 0.62
          },
          {
            "t": 0.54,
            "x": 0.6,
            "y": 0.62
          }
        ],
        "count": 3,
        "spread": 20
      },
      "status": null,
      "sfx": "nature",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/nature/earth-spike",
      "file": "assets/effects/2d/nature/earth-spike/earth-spike.js",
      "metaFile": "assets/effects/2d/nature/earth-spike/meta.json",
      "icon": "assets/icons/earth-spike.png"
    },
    {
      "id": "entangling-roots",
      "name": "Entangling Roots",
      "category": "nature",
      "tags": [
        "nature",
        "roots",
        "control"
      ],
      "description": "Thorny roots and vines emerge from the ground and wrap around the target.",
      "descriptionFr": "Des racines et lianes épineuses sortent du sol et s'enroulent autour de la cible.",
      "duration": 1.5,
      "blend": "lighter",
      "order": 8,
      "loopable": true,
      "colors": {
        "primary": "#8fcf6a",
        "secondary": "#d9ffb0"
      },
      "impact": {
        "times": [
          {
            "t": 0.45,
            "x": 0.5,
            "y": 0.5
          }
        ],
        "count": 1,
        "spread": 6
      },
      "status": null,
      "sfx": "nature",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/nature/entangling-roots",
      "file": "assets/effects/2d/nature/entangling-roots/entangling-roots.js",
      "metaFile": "assets/effects/2d/nature/entangling-roots/meta.json",
      "icon": "assets/icons/entangling-roots.png"
    },
    {
      "id": "regeneration",
      "name": "Regeneration",
      "category": "nature",
      "tags": [
        "heal",
        "regen",
        "aura"
      ],
      "description": "Regeneration aura pulses around target, with green rings and rising particles.",
      "descriptionFr": "Une aura de régénération pulse autour de la cible, avec anneaux verts et particules montantes.",
      "duration": 1.6,
      "blend": "lighter",
      "order": 9,
      "loopable": true,
      "colors": {
        "primary": "#7fe0a0",
        "secondary": "#d9ffcf"
      },
      "impact": {
        "times": [
          {
            "t": 0.4,
            "x": 0.5,
            "y": 0.5
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "heal",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/nature/regeneration",
      "file": "assets/effects/2d/nature/regeneration/regeneration.js",
      "metaFile": "assets/effects/2d/nature/regeneration/meta.json",
      "icon": "assets/icons/regeneration.png"
    },
    {
      "id": "chaos-bolt",
      "name": "Chaos Bolt",
      "category": "chaos",
      "tags": [
        "chaos",
        "projectile",
        "unstable",
        "spell"
      ],
      "description": "Unstable energy bolt zigzags to target, crackling trail, irregular starburst impact. The spell that breaks the rules.",
      "descriptionFr": "Un trait d'énergie instable qui zigzague vers la cible, avec une traînée qui crépite et un impact en étoile irrégulière. Le sort qui ne suit aucune règle.",
      "duration": 0.86,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#ff4d8d",
        "secondary": "#7dffd4"
      },
      "impact": {
        "times": [
          {
            "t": 0.6,
            "x": 0.7,
            "y": 0.42
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "dark",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/chaos/chaos-bolt",
      "file": "assets/effects/2d/chaos/chaos-bolt/chaos-bolt.js",
      "metaFile": "assets/effects/2d/chaos/chaos-bolt/meta.json",
      "icon": "assets/icons/effects/chaos-bolt.png"
    },
    {
      "id": "hex-burst",
      "name": "Hex Burst",
      "category": "chaos",
      "tags": [
        "chaos",
        "rune",
        "hex",
        "aoe"
      ],
      "description": "Unstable seal appears, explodes into multi-colored spikes and shards. For explosive curse spells or rune traps.",
      "descriptionFr": "Un sceau instable apparaît puis explose en pointes et éclats multicolores. Pour un sort de malédiction explosive ou un piège runique.",
      "duration": 0.85,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#ff4d8d",
        "secondary": "#ffd27a"
      },
      "impact": {
        "times": [
          {
            "t": 0.16,
            "x": 0.5,
            "y": 0.5
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "thunder",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/chaos/hex-burst",
      "file": "assets/effects/2d/chaos/hex-burst/hex-burst.js",
      "metaFile": "assets/effects/2d/chaos/hex-burst/meta.json",
      "icon": "assets/icons/effects/hex-burst.png"
    },
    {
      "id": "wild-surge",
      "name": "Wild Surge",
      "category": "chaos",
      "tags": [
        "chaos",
        "surge",
        "columns",
        "aoe"
      ],
      "description": "Three columns of raw energy erupt from the ground sequentially, with unstable arcs and projections. An AOE spell gone wild.",
      "descriptionFr": "Trois colonnes d'énergie brute jaillissent du sol l'une après l'autre, avec arcs instables et projections. Un sort de zone qui s'emballe.",
      "duration": 1.15,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#ff3d7f",
        "secondary": "#9dffb0"
      },
      "impact": {
        "times": [
          {
            "t": 0.28,
            "x": 0.22,
            "y": 0.84
          },
          {
            "t": 0.52,
            "x": 0.5,
            "y": 0.84
          },
          {
            "t": 0.76,
            "x": 0.78,
            "y": 0.84
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "thunder",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/chaos/wild-surge",
      "file": "assets/effects/2d/chaos/wild-surge/wild-surge.js",
      "metaFile": "assets/effects/2d/chaos/wild-surge/meta.json",
      "icon": "assets/icons/effects/wild-surge.png"
    },
    {
      "id": "arcane-staff",
      "name": "Arcane Staff",
      "category": "chaos",
      "tags": [
        "staff",
        "arcane",
        "magic",
        "bolt"
      ],
      "description": "Runic staff glows, arcane circle appears, energy bolt strikes target.",
      "descriptionFr": "Le bâton runique s'illumine, un cercle arcanique apparaît et un trait d'énergie frappe la cible.",
      "duration": 1.05,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#b48bef",
        "secondary": "#e6d4ff"
      },
      "impact": {
        "times": [
          {
            "t": 0.55,
            "x": 0.6,
            "y": 0.46
          }
        ],
        "count": 1,
        "spread": 10
      },
      "status": null,
      "sfx": "dark",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/chaos/arcane-staff",
      "file": "assets/effects/2d/chaos/arcane-staff/arcane-staff.js",
      "metaFile": "assets/effects/2d/chaos/arcane-staff/meta.json",
      "icon": "assets/icons/arcane-staff.png"
    },
    {
      "id": "stun",
      "name": "Stun",
      "category": "status",
      "tags": [
        "status",
        "stun",
        "control",
        "debuff"
      ],
      "description": "Dizzy stars orbit the target: pop in, spin while the stun lasts, then fall away. Start / loop / end states.",
      "descriptionFr": "Des étoiles de vertige apparaissent, tournent autour de la cible pendant l'étourdissement, puis retombent. Début, boucle et fin.",
      "duration": 2.7,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#ffd76a",
        "secondary": "#fff4c8"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.3,
        "loop": 0.65,
        "end": 0.45
      },
      "sfx": "utility",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/stun",
      "file": "assets/effects/2d/status/stun/stun.js",
      "metaFile": "assets/effects/2d/status/stun/meta.json",
      "icon": "assets/icons/effects/stun.png"
    },
    {
      "id": "poison",
      "name": "Poison",
      "category": "status",
      "tags": [
        "status",
        "poison",
        "dots",
        "debuff"
      ],
      "description": "Green bubbles rise from a sickly pool: the aura appears, keeps bubbling, then dissolves. Start / loop / end states.",
      "descriptionFr": "Des bulles vertes montent d'une flaque malsaine. L'aura apparaît, continue de bouillonner, puis se dissipe. Début, boucle et fin.",
      "duration": 3.25,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#7be07a",
        "secondary": "#d6ffb0"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.35,
        "loop": 0.8,
        "end": 0.5
      },
      "sfx": "nature",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/poison",
      "file": "assets/effects/2d/status/poison/poison.js",
      "metaFile": "assets/effects/2d/status/poison/meta.json",
      "icon": "assets/icons/poison.png"
    },
    {
      "id": "burn",
      "name": "Burn",
      "category": "status",
      "tags": [
        "status",
        "burn",
        "fire",
        "dots"
      ],
      "description": "Flames float in mid-air around an invisible body: no character drawn, just fire clinging to the silhouette. Start / loop / end states.",
      "descriptionFr": "Des flammes flottent autour d'un corps invisible : aucun personnage n'est dessiné, seul le feu épouse la silhouette. Début, boucle et fin.",
      "duration": 2.5,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#ff8a3c",
        "secondary": "#ffd9a0"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.25,
        "loop": 0.6,
        "end": 0.45
      },
      "sfx": "fire",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/burn",
      "file": "assets/effects/2d/status/burn/burn.js",
      "metaFile": "assets/effects/2d/status/burn/meta.json",
      "icon": "assets/icons/effects/burn.png"
    },
    {
      "id": "frozen",
      "name": "Frozen",
      "category": "status",
      "tags": [
        "status",
        "frozen",
        "ice",
        "debuff"
      ],
      "description": "Ice crystals seal the target, frost shimmers while the freeze holds, then the shell cracks apart. Start / loop / end states.",
      "descriptionFr": "Des cristaux de glace emprisonnent la cible. Le givre scintille tant que le gel dure, puis la coque se fissure et se brise. Début, boucle et fin.",
      "duration": 3.15,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#8fdcff",
        "secondary": "#e8fbff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.35,
        "loop": 0.75,
        "end": 0.55
      },
      "sfx": "ice",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/frozen",
      "file": "assets/effects/2d/status/frozen/frozen.js",
      "metaFile": "assets/effects/2d/status/frozen/meta.json",
      "icon": "assets/icons/effects/frozen.png"
    },
    {
      "id": "bleed",
      "name": "Bleed",
      "category": "status",
      "tags": [
        "status",
        "bleed",
        "dot",
        "wound"
      ],
      "description": "A wound drips: droplets fall and pool, keep bleeding in a loop, then stop. Start / loop / end states.",
      "descriptionFr": "Une blessure saigne : les gouttes tombent et forment une flaque, puis le saignement se poursuit en boucle avant de s'arrêter. Début, boucle et fin.",
      "duration": 2.9,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#ff5964",
        "secondary": "#ffc2c8"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.3,
        "loop": 0.7,
        "end": 0.5
      },
      "sfx": "impact",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/bleed",
      "file": "assets/effects/2d/status/bleed/bleed.js",
      "metaFile": "assets/effects/2d/status/bleed/meta.json",
      "icon": "assets/icons/effects/bleed.png"
    },
    {
      "id": "regen",
      "name": "Regen",
      "category": "status",
      "tags": [
        "status",
        "regen",
        "heal",
        "buff"
      ],
      "description": "A soft green blessing: motes bloom around the target, keep rising in a loop, then settle. Start / loop / end states.",
      "descriptionFr": "Une douce bénédiction verte : des particules éclosent autour de la cible, continuent de s'élever en boucle, puis retombent. Début, boucle et fin.",
      "duration": 3.1,
      "blend": "lighter",
      "order": 6,
      "loopable": true,
      "colors": {
        "primary": "#9dffb0",
        "secondary": "#fff0b0"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.4,
        "loop": 0.75,
        "end": 0.45
      },
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/regen",
      "file": "assets/effects/2d/status/regen/regen.js",
      "metaFile": "assets/effects/2d/status/regen/meta.json",
      "icon": "assets/icons/effects/regen.png"
    },
    {
      "id": "fairy",
      "name": "Fairy",
      "category": "status",
      "tags": [
        "status",
        "buff",
        "fairy",
        "heal"
      ],
      "description": "A tiny fairy circles the target trailing sparkles. Appears, keeps orbiting, then flutters away. Start / loop / end states.",
      "descriptionFr": "Une petite fée tourne autour de la cible en semant des étincelles. Elle apparaît, poursuit sa ronde, puis s'envole. Début, boucle et fin.",
      "duration": 3.4,
      "blend": "lighter",
      "order": 7,
      "loopable": true,
      "colors": {
        "primary": "#ffb8f0",
        "secondary": "#eaffff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.45,
        "loop": 0.8,
        "end": 0.55
      },
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/fairy",
      "file": "assets/effects/2d/status/fairy/fairy.js",
      "metaFile": "assets/effects/2d/status/fairy/meta.json",
      "icon": "assets/icons/effects/fairy.png"
    },
    {
      "id": "haste",
      "name": "Haste",
      "category": "status",
      "tags": [
        "status",
        "buff",
        "haste",
        "speed"
      ],
      "description": "Cyan wind streaks whip around the target in the direction of travel. Spins up, keeps rushing, then settles. Start / loop / end states.",
      "descriptionFr": "Des traînées de vent cyan tourbillonnent autour de la cible dans le sens de son déplacement. Elles accélèrent, gardent leur élan, puis s'apaisent. Début, boucle et fin.",
      "duration": 2.5,
      "blend": "lighter",
      "order": 8,
      "loopable": true,
      "colors": {
        "primary": "#6fe9ff",
        "secondary": "#e0fbff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.3,
        "loop": 0.6,
        "end": 0.4
      },
      "sfx": "utility",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/haste",
      "file": "assets/effects/2d/status/haste/haste.js",
      "metaFile": "assets/effects/2d/status/haste/meta.json",
      "icon": "assets/icons/effects/haste.png"
    },
    {
      "id": "shield",
      "name": "Shield",
      "category": "status",
      "tags": [
        "status",
        "buff",
        "shield",
        "protection"
      ],
      "description": "A hexagonal barrier snaps up around the target and shimmers while it holds, then cracks and falls. Start / loop / end states.",
      "descriptionFr": "Une barrière hexagonale se déploie d'un coup autour de la cible et scintille tant qu'elle tient, puis se fissure et s'effondre. Début, boucle et fin.",
      "duration": 3.6,
      "blend": "lighter",
      "order": 9,
      "loopable": true,
      "colors": {
        "primary": "#8fb8ff",
        "secondary": "#eaf2ff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.4,
        "loop": 0.9,
        "end": 0.5
      },
      "sfx": "holy",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/shield",
      "file": "assets/effects/2d/status/shield/shield.js",
      "metaFile": "assets/effects/2d/status/shield/meta.json",
      "icon": "assets/icons/shield.png"
    },
    {
      "id": "power-charge",
      "name": "Power Charge",
      "category": "status",
      "tags": [
        "status",
        "buff",
        "charge",
        "energy"
      ],
      "description": "Golden energy erupts around the target and keeps streaming upward, anime-style. Charges up, holds with lightning, then dissipates. Start / loop / end states.",
      "descriptionFr": "Une énergie dorée jaillit autour de la cible et fuse vers le haut, façon anime. Elle se charge, persiste avec des éclairs, puis se dissipe. Début, boucle et fin.",
      "duration": 2.95,
      "blend": "lighter",
      "order": 10,
      "loopable": true,
      "colors": {
        "primary": "#ffe066",
        "secondary": "#fff6c8"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.35,
        "loop": 0.7,
        "end": 0.5
      },
      "sfx": "thunder",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/power-charge",
      "file": "assets/effects/2d/status/power-charge/power-charge.js",
      "metaFile": "assets/effects/2d/status/power-charge/meta.json",
      "icon": "assets/icons/effects/power-charge.png"
    },
    {
      "id": "might",
      "name": "Might",
      "category": "status",
      "tags": [
        "status",
        "buff",
        "rage",
        "aura"
      ],
      "description": "A red battle aura pulses around the target with shockwaves and rising embers. Ignites, keeps pulsing, then burns out. Start / loop / end states.",
      "descriptionFr": "Une aura de combat rouge pulse autour de la cible, avec des ondes de choc et des braises ascendantes. Elle s'embrase, pulse, puis s'éteint. Début, boucle et fin.",
      "duration": 2.7,
      "blend": "lighter",
      "order": 11,
      "loopable": true,
      "colors": {
        "primary": "#ff5a4a",
        "secondary": "#ffd0a0"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.3,
        "loop": 0.65,
        "end": 0.45
      },
      "sfx": "fire",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/might",
      "file": "assets/effects/2d/status/might/might.js",
      "metaFile": "assets/effects/2d/status/might/meta.json",
      "icon": "assets/icons/effects/might.png"
    },
    {
      "id": "focus",
      "name": "Focus",
      "category": "status",
      "tags": [
        "status",
        "buff",
        "focus",
        "concentration"
      ],
      "description": "Calm rings and orbiting runes lock the mind in place. Appears, circles steadily, then dissolves. Start / loop / end states.",
      "descriptionFr": "Des anneaux paisibles et des runes en orbite fixent l'attention. L'effet apparaît, tourne à un rythme régulier, puis se dissipe. Début, boucle et fin.",
      "duration": 3.25,
      "blend": "lighter",
      "order": 12,
      "loopable": true,
      "colors": {
        "primary": "#a98cff",
        "secondary": "#e8e0ff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": {
        "start": 0.4,
        "loop": 0.8,
        "end": 0.45
      },
      "sfx": "utility",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/status/focus",
      "file": "assets/effects/2d/status/focus/focus.js",
      "metaFile": "assets/effects/2d/status/focus/meta.json",
      "icon": "assets/icons/effects/focus.png"
    },
    {
      "id": "katana-draw",
      "name": "Katana Draw",
      "category": "legendary",
      "tags": [
        "legendary",
        "katana",
        "slash",
        "iai"
      ],
      "description": "An iai draw: one impossibly clean cut across the target, silver-blue afterimages and a glint where the blade leaves.",
      "descriptionFr": "Un dégainé d'iai : une coupe d'une netteté irréelle traverse la cible, avec des rémanences bleu argenté et un éclat au départ de la lame.",
      "duration": 0.6,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#9fe8ff",
        "secondary": "#ffffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.22,
            "x": 0.5,
            "y": 0.46
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "slash",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/legendary/katana-draw",
      "file": "assets/effects/2d/legendary/katana-draw/katana-draw.js",
      "metaFile": "assets/effects/2d/legendary/katana-draw/meta.json",
      "icon": "assets/icons/effects/katana-draw.png"
    },
    {
      "id": "storm-hammer",
      "name": "Storm Hammer",
      "category": "legendary",
      "tags": [
        "legendary",
        "hammer",
        "lightning",
        "slam"
      ],
      "description": "A rune hammer falls wreathed in lightning and detonates on impact, bolts crawling outward from the crater.",
      "descriptionFr": "Un marteau runique s'abat, enveloppé d'éclairs, et explose à l'impact. Des arcs électriques se propagent depuis le cratère.",
      "duration": 0.95,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#8f9bff",
        "secondary": "#e8f6ff"
      },
      "impact": {
        "times": [
          {
            "t": 0.42,
            "x": 0.58,
            "y": 0.8
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "thunder",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/legendary/storm-hammer",
      "file": "assets/effects/2d/legendary/storm-hammer/storm-hammer.js",
      "metaFile": "assets/effects/2d/legendary/storm-hammer/meta.json",
      "icon": "assets/icons/effects/storm-hammer.png"
    },
    {
      "id": "flame-sword",
      "name": "Flame Sword",
      "category": "legendary",
      "tags": [
        "legendary",
        "sword",
        "fire",
        "slash"
      ],
      "description": "A burning greatsword cleaves diagonally: the blade leaves a trail of fire and the tip erupts.",
      "descriptionFr": "Une épée à deux mains enflammée fend l'air en diagonale : la lame laisse une traînée de feu et la pointe jaillit dans une gerbe de flammes.",
      "duration": 0.7,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#ff7a2a",
        "secondary": "#ffe6c2"
      },
      "impact": {
        "times": [
          {
            "t": 0.3,
            "x": 0.49,
            "y": 0.54
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "fire",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/legendary/flame-sword",
      "file": "assets/effects/2d/legendary/flame-sword/flame-sword.js",
      "metaFile": "assets/effects/2d/legendary/flame-sword/meta.json",
      "icon": "assets/icons/effects/flame-sword.png"
    },
    {
      "id": "frost-glaive",
      "name": "Frost Glaive",
      "category": "legendary",
      "tags": [
        "legendary",
        "glaive",
        "ice",
        "sweep"
      ],
      "description": "A frozen glaive sweeps wide and leaves a row of ice spikes along the path before shattering at the tip.",
      "descriptionFr": "Une vouge givrée balaie un large arc, laissant une rangée de pics de glace dans son sillage avant que la glace n'éclate à la pointe.",
      "duration": 0.85,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#8fdcff",
        "secondary": "#eaffff"
      },
      "impact": {
        "times": [
          {
            "t": 0.3,
            "x": 0.58,
            "y": 0.52
          },
          {
            "t": 0.44,
            "x": 0.84,
            "y": 0.5
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "ice",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/legendary/frost-glaive",
      "file": "assets/effects/2d/legendary/frost-glaive/frost-glaive.js",
      "metaFile": "assets/effects/2d/legendary/frost-glaive/meta.json",
      "icon": "assets/icons/effects/frost-glaive.png"
    },
    {
      "id": "void-scythe",
      "name": "Void Scythe",
      "category": "legendary",
      "tags": [
        "legendary",
        "scythe",
        "dark",
        "void"
      ],
      "description": "A scythe of pure void sweeps a wide crescent, tearing a rift that pulls soul wisps inward.",
      "descriptionFr": "Une faux de vide pur décrit un large croissant et déchire une faille qui aspire des lueurs d'âmes.",
      "duration": 0.9,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#b06bff",
        "secondary": "#ffd6f0"
      },
      "impact": {
        "times": [
          {
            "t": 0.36,
            "x": 0.66,
            "y": 0.5
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "dark",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/legendary/void-scythe",
      "file": "assets/effects/2d/legendary/void-scythe/void-scythe.js",
      "metaFile": "assets/effects/2d/legendary/void-scythe/meta.json",
      "icon": "assets/icons/effects/void-scythe.png"
    },
    {
      "id": "dragon-spear",
      "name": "Dragon Spear",
      "category": "legendary",
      "tags": [
        "legendary",
        "spear",
        "dragon",
        "thrust"
      ],
      "description": "A dragon-headed spear pierces forward, its energy coiling around the shaft before bursting at the tip.",
      "descriptionFr": "Une lance à tête de dragon frappe droit devant. Son énergie s'enroule autour de la hampe avant d'éclater à la pointe.",
      "duration": 0.8,
      "blend": "lighter",
      "order": 6,
      "loopable": true,
      "colors": {
        "primary": "#ffb35c",
        "secondary": "#ffe066"
      },
      "impact": {
        "times": [
          {
            "t": 0.34,
            "x": 0.85,
            "y": 0.47
          }
        ],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "weapon",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/legendary/dragon-spear",
      "file": "assets/effects/2d/legendary/dragon-spear/dragon-spear.js",
      "metaFile": "assets/effects/2d/legendary/dragon-spear/meta.json",
      "icon": "assets/icons/effects/dragon-spear.png"
    },
    {
      "id": "loot-pickup",
      "name": "Loot Pickup",
      "category": "utility",
      "tags": [
        "loot",
        "pickup",
        "reward"
      ],
      "description": "A faceted gem pops up from the ground, then bursts into golden sparks as it is collected.",
      "descriptionFr": "Une gemme taillée bondit du sol, puis éclate en étincelles dorées au ramassage.",
      "duration": 0.9,
      "blend": "lighter",
      "order": 1,
      "loopable": true,
      "colors": {
        "primary": "#ffbc43",
        "secondary": "#fff1aa"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "utility",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/utility/loot-pickup",
      "file": "assets/effects/2d/utility/loot-pickup/loot-pickup.js",
      "metaFile": "assets/effects/2d/utility/loot-pickup/meta.json",
      "icon": "assets/icons/effects/loot-pickup.png"
    },
    {
      "id": "save-point",
      "name": "Save Point",
      "category": "utility",
      "tags": [
        "save",
        "checkpoint",
        "beacon"
      ],
      "description": "A cyan beacon lights up over a ground seal, sending soft rings upward to confirm a save.",
      "descriptionFr": "Une balise cyan s'allume au-dessus d'un sceau au sol. Des anneaux lumineux s'élèvent pour confirmer la sauvegarde.",
      "duration": 1.35,
      "blend": "lighter",
      "order": 2,
      "loopable": true,
      "colors": {
        "primary": "#55cbff",
        "secondary": "#d3faff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "utility",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/utility/save-point",
      "file": "assets/effects/2d/utility/save-point/save-point.js",
      "metaFile": "assets/effects/2d/utility/save-point/meta.json",
      "icon": "assets/icons/effects/save-point.png"
    },
    {
      "id": "quest-complete",
      "name": "Quest Complete",
      "category": "utility",
      "tags": [
        "quest",
        "complete",
        "success"
      ],
      "description": "A green check mark draws itself inside a bright badge, followed by a small fan of celebratory sparks.",
      "descriptionFr": "Une coche verte se dessine dans un médaillon lumineux, puis une petite gerbe d'étincelles célèbre la validation de la quête.",
      "duration": 1.15,
      "blend": "lighter",
      "order": 3,
      "loopable": true,
      "colors": {
        "primary": "#5ee48b",
        "secondary": "#d9ffe1"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "utility",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/utility/quest-complete",
      "file": "assets/effects/2d/utility/quest-complete/quest-complete.js",
      "metaFile": "assets/effects/2d/utility/quest-complete/meta.json",
      "icon": "assets/icons/effects/quest-complete.png"
    },
    {
      "id": "interaction-unavailable",
      "name": "Interaction Unavailable",
      "category": "utility",
      "tags": [
        "interaction",
        "blocked",
        "denied"
      ],
      "description": "A red prohibition sign gives a quick side-to-side shake and fades, signaling that an action is unavailable.",
      "descriptionFr": "Un symbole d'interdiction rouge oscille brièvement de gauche à droite, puis s'efface pour signaler une action indisponible.",
      "duration": 0.65,
      "blend": "lighter",
      "order": 4,
      "loopable": true,
      "colors": {
        "primary": "#ff625c",
        "secondary": "#ffd2bb"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "utility",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/utility/interaction-unavailable",
      "file": "assets/effects/2d/utility/interaction-unavailable/interaction-unavailable.js",
      "metaFile": "assets/effects/2d/utility/interaction-unavailable/meta.json",
      "icon": "assets/icons/effects/interaction-unavailable.png"
    },
    {
      "id": "spawn-despawn",
      "name": "Spawn & Despawn",
      "category": "utility",
      "tags": [
        "spawn",
        "despawn",
        "summon",
        "vanish"
      ],
      "description": "Particles gather into a lit silhouette and scatter again, showing an entity appearing and disappearing.",
      "descriptionFr": "Des particules s'assemblent en une silhouette lumineuse, puis se dispersent : une entité apparaît avant de disparaître.",
      "duration": 1.45,
      "blend": "lighter",
      "order": 5,
      "loopable": true,
      "colors": {
        "primary": "#ac83ff",
        "secondary": "#f3dcff"
      },
      "impact": {
        "times": [],
        "count": 1,
        "spread": 0
      },
      "status": null,
      "sfx": "utility",
      "engine": "canvas2d",
      "stage": "320x180",
      "path": "assets/effects/2d/utility/spawn-despawn",
      "file": "assets/effects/2d/utility/spawn-despawn/spawn-despawn.js",
      "metaFile": "assets/effects/2d/utility/spawn-despawn/meta.json",
      "icon": "assets/icons/effects/spawn-despawn.png"
    }
  ]
};

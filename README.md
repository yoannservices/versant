# Ski et snowboard – Versant

> Ancien nom : Steep Peaks. Le dossier et les clés de sauvegarde gardent l’ancien nom.

Sports de montagne en monde ouvert : on dévale une grande chaîne enneigée (rayon d'environ 3 km, générée par code) en **snowboard**, en **ski** ou en **wingsuit**, on s'entraîne dans un snowpark et on enchaîne des défis chronométrés pour gagner des médailles, de l'XP et du matériel.

Seuls le skieur et le snowboardeur sont de vrais modèles .glb (crédits dans `assets/models/CREDITS.md`). Le terrain, la neige, la végétation, le ciel et les sons sont générés par code. Three.js par import map, sans build.

## Ce qu'on y fait

- **Trois disciplines**, changées à tout moment (touches 1/2/3 ou roue Tab) : snowboard, ski, wingsuit (vol plané avec angle d'attaque, portance, traînée, décrochage, virage à l'inclinaison). On peut sauter d'un tremplin et passer en wingsuit.
- **Monde ouvert** : relief en tuiles chargées autour du joueur, 6 sommets de départ, points d'intérêt (cabane du trappeur, lac gelé, belvédère, grotte de glace, refuge, cascade gelée...) et une carte (M) pour se téléporter.
- **Snowpark** : kickers, rails et boîtes pour les grinds, avec figures (grabs E/F/G, rotations, flips) et score de combo.
- **Défis** par discipline, médailles bronze/argent/or : descentes chrono (snowboard, slalom ski, vol de 1,8 km en wingsuit), descentes libres de 250 m, score en 60 s dans le park, saut géant, vol rasant et distance de vol en wingsuit.
- **Météo** (soleil, neige, brouillard, blizzard) et **cycle jour/nuit** : la visibilité et le risque d'avalanche en dépendent.
- **Avalanches** : déclenchées par une plaque à vent quand le risque monte (plus vite en blizzard) ou à la main (X) ; une coulée de neige suit la pente et te fait chuter si elle te rattrape.
- **Chutes** en ragdoll et relance (R).
- **Progression** : l'XP débloque par niveau des planches, skis, combinaisons de wingsuit (stats de vitesse, adhérence, pop, agilité, portance) et des tenues. Sauvegarde automatique dans `localStorage`.

## Touches (AZERTY)

| Touche | Action |
|---|---|
| Z S / Q D | Se pencher en avant (tuck) ou freiner, tourner (flèches aussi) |
| Espace | Maintenir puis relâcher : saut |
| E / F / G | Grabs en l'air |
| Maj | Dérapage |
| 1 / 2 / 3 | Snowboard / ski / wingsuit |
| Tab (maintenir) | Roue des disciplines, le temps ralentit |
| C | Changer de caméra |
| M | Carte |
| T | Prochain point de départ (téléportation) |
| B | Changer la météo |
| N | Avancer l'heure de 3 h |
| X | Déclencher une avalanche (il faut une pente) |
| V | Abandonner le défi en cours |
| R | Relancer après une chute |
| P / Échap | Pause |

Manette supportée (sticks, A saut, B/X/Y grabs, LB/RB changer de discipline).

## Lancer

Servir le dossier `web/` puis ouvrir `loisirs/ski-snowboard-versant/index.html` :

```
npx --yes http-server . -p 5180 -c-1 -o
```

## Arborescence

```
src/core        config, entrées (clavier, manette), sauvegarde
src/world       heightmap, terrain en tuiles, végétation, ciel, météo, avalanche, snowpark
src/player      joueur, ski, snowboard, wingsuit, personnage
src/gameplay    figures, défis, progression (XP, matériel)
src/camera      caméra de suivi
src/ui          HUD, carte, roue des disciplines
src/audio       sons synthétisés
src/main.js     boucle principale
```

## Fiche technique

Résumé de ce que fait le code, tenu à jour à chaque modification : le lire suffit pour vérifier une information sans relire tout le jeu.

- **Personnages** : `skier_low_poly_character.glb` et `low_poly_snowboarder.glb`, découpés en articulations (`src/player/character.js`).
- **Caméras (C, `src/camera/followcam.js`)** : Vue 3e personne, Vue subjective, Caméra libre (ZQSD, Espace/Maj, glisser pour regarder).
- **Sauvegarde** : `steepPeaks.v1`.
- **DA** : carte topographique d’alpinisme. Blanc neige, gris ardoise (`#4f5f6d`), rouge de secours (`#b3262c`) en accent rare. Polices : Archivo (secours Helvetica/Arial). Courbes de niveau tracées à partir du relief réel (`src/ui/topo.js`, partagé par l’accueil et la carte). Styles : `src/ui/style.css`. Pas de décor vectoriel, pas d’image.
- **Accueil** : ouvert au lancement (`home.show()` dans `src/main.js`), le jeu est figé tant qu’il est ouvert. Départs numérotés sur la carte, liste des défis à droite (`src/ui/home.js`). Échap le ferme ; « Réglages » ouvre l’onglet Réglages du menu. Le HUD commun est désactivé (`data-hk-skip="map compass pause"` dans `index.html`).

## Crédits des modèles 3D

Skieur et snowboardeur : voir `assets/models/CREDITS.md` (CC-BY, Sketchfab).


## Interface (2026-12-11)
Thème sombre et calme (bloc daté à la fin de la feuille de style).

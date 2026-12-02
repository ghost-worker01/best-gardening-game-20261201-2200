# best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ghost-worker01/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ghost-worker01/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Kebun Empat Musim (Four-Season Garden)

An original 2D canvas gardening game for the make.fun "Make the best gardening game" bounty.

You run a 4×6 garden across 28 days and 4 seasons. Plant 6 original crops, water the soil, pull weeds, and chase the 1,500-coin goal.

## Crops

- Carrot (2 days, Spring), Strawberry (3 days, Spring)
- Tomato (4 days, Summer), Corn (5 days, Summer)
- Pumpkin (6 days, Autumn), Cabbage (4 days, Winter)

Each crop has 5 growth stages. Crops only grow when soil moisture is 25 or higher.

## Mechanics

- Soil moisture 0–100 carries across days; the watering can holds 100 (20 per water, free refill at the pond)
- Random weeds slow growth (clear them with the hoe)
- Daily weather: sunny / cloudy / rainy (rain waters all beds for free)
- Season bonus: 1.5× growth and 1.5× sell price for crops in their favourite season
- Seed shop with 6 prices; goal 1,500 coins in 28 days, with a final rating (Seedling → Master Gardener)

## Controls

- Mouse: click beds, seed rows, buttons
- Keyboard: 1–6 seeds, Q hoe, W can, E basket, P pond, Space end day, H help, M mute, R restart

## Run it

```sh
node serve.ts   # serves the game at http://localhost:8080
```

Or open `game/index.html` directly. No network, no external assets; all graphics are Canvas 2D and all sound is synthesized WebAudio.

## Entry

`main.ts` is the Node 22 entrypoint (deterministic). `vendor/makefun-game.ts` is the kit file, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ghost-worker01&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

# One more day

A pixel-art roguelike for quitting a substance. There is a tower nobody has ever found the top of. Every clean day climbs one floor and pays XP and coins.

![The seven skies around the tower](previews/8-seven-skies.png)

## Play it

Download the files and open `index.html` in a browser. There is nothing to install or build.

Your save stays in that browser. Clearing the browser's data deletes it.

## How it works

- **A clean day is a floor.** Milestone days are boss floors, and each boss you beat lets you pick one of three boons.
- **The sky follows the stages of getting over an addiction.** See the table below. The foot of the tower is dark, mossy and has no windows. Light comes in from floor 15.
- **Coins** buy power-ups your fella wears, like hats, earrings and watches. Each one has a perk.
- **Outfits** unlock by how many clean days you've had in total.
- **Four minigames** pay XP, and a breathing fight helps with cravings.
- **A slip ends the run, not your progress.** Level, coins, power-ups and outfits all stay.

## The seven skies

| Floors | Sky | Stage |
| --- | --- | --- |
| 0 to 14 | The Storm | Withdrawal |
| 15 to 45 | The Pink Cloud | The honeymoon |
| 46 to 120 | The Long Grey | The wall |
| 121 to 180 | Clear Skies | Adjustment |
| 181 to 365 | Golden Hour | Resolution |
| 366 to 1,825 | Northern Lights | Sustained remission |
| 1,826 and up | The Stars | Stable remission |

The first five follow the recovery roadmap used in the [Matrix treatment programme](https://library.samhsa.gov/sites/default/files/sma13-4153.pdf). The last two use [researchers' terms for long-term remission](https://psychiatryonline.org/doi/10.1176/appi.ajp.21090963). They are rough guides, and people move at their own pace.

## What's in each file

| File | What it holds |
| --- | --- |
| `index.html` | The page |
| `css/style.css` | How the menus, buttons and popups look |
| `js/pix.js` | The pixel painter that all the art is drawn with |
| `js/fella.js` | The character: bodies, poses, hair, faces |
| `js/gear.js` | Outfits and power-ups |
| `js/world.js` | The shop, wardrobe and arcade rooms, bosses, props and icons |
| `js/fx.js` | Sounds and confetti |
| `js/sky.js` | The seven stages, and the sky, clouds and weather for each |
| `js/tower.js` | The tower: walls, door, yard and the room on every floor |
| `js/rules.js` | Days, XP, coins, boons and saving |
| `js/arcade.js` | The minigames and the craving fight |
| `js/opening.js` | The opening: the road, the look up, the walk to the door |
| `js/ui.js` | The screens, popups and first-time setup |

All the art is drawn in code, so there are no image files to replace.

## If you need a person

This is a game, not medical care. Stopping alcohol or benzos suddenly after heavy use can be dangerous, so talk to a doctor first. In the US, SAMHSA's free helpline is 1-800-662-4357, day and night. For other countries, see [findahelpline.com](https://findahelpline.com).

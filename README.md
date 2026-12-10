# VisionFit

**See it. Style it. Wear it.**

**Live demo:** https://reuben290.github.io/VisionFit/

VisionFit turns the clothes you already own into a digital wardrobe. An AI stylist picks outfits for you, and an avatar of you wears them before you get dressed.

This repo holds the interactive product site. It is plain HTML, CSS and JavaScript, so there is no build step.

## Run it

Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
# or
python -m http.server 8000
```

## What's inside

| Section | What you can do |
| --- | --- |
| Digital wardrobe | Search ("blue shirt", "leather"), filter by category, pick an item to see scored matches |
| Dress me | Set temperature, sky, occasion and mood; get a ranked outfit with a reason for each pick; rate it; spin outfit roulette |
| Avatar try-on | Skin tone, hair and head coverings (including hijab and head wrap), build, scenes, night lighting, spin and catwalk |
| Creative Studio | Type a garment ("cropped olive hoodie in kente") or build one by hand: colour, pattern (kente, ankara, tie-dye and more), fabric, hem. Save it as a concept item the stylist can use |
| Wear tracker | Wear heatmap, % of wardrobe worn, forgotten gems, cost per wear, gap finder, packing planner |
| Style DNA | Four-question quiz that ends in a shareable archetype card |
| Social | Fit-check voting, stylist personas (hype friend, strict editor, grandma), badges that unlock as you use the site |

Every garment is drawn as SVG (`js/garments.js`), so it can be recoloured, repatterned and reshaped live. Outfit ranking is a rules engine in `js/app.js`: formality per occasion, warmth against temperature, rain rules, colour harmony on the hue wheel, pattern clashes, recently worn items, and your thumbs up and down.

## Motion and interaction

All of it lives in `js/effects.js` and respects `prefers-reduced-motion`:

- Smooth scrolling (Lenis) and a sticky nav that hides on scroll down
- Dropdown menus with keyboard support
- Custom cursor with contextual labels, and a cursor spotlight on dark sections
- Magnetic buttons, tilt cards with glare, scroll reveal
- 3D parallax hero with god rays
- Back-to-top button with a scroll-progress ring

## Structure

```
index.html
css/style.css
js/garments.js   SVG garment renderer, wardrobe data, colour logic
js/effects.js    motion layer
js/app.js        product demos
```

## Roadmap

1. MVP: upload, auto-tagging, digital wardrobe, rule-based outfits, wear tracker
2. Smart stylist: ML ranking, weather and calendar, occasion mode, ratings, packing planner
3. 3D and try-on: avatar creator, photo-to-3D garments, cloth physics, AR mirror
4. Create and connect: Creative Studio, challenges, swaps, runway, marketplace

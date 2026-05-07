# Build a Buzz!

Build a Buzz! is a browser-based home bar recipe finder that helps you turn the ingredients on your shelf into cocktail ideas. Add what you have, then see which drinks you can make right now and which ones are only one or two ingredients away.

## Features

- Match your available ingredients against 140 cocktail recipes
- See drinks that are ready now or nearly complete
- Add ingredients manually, paste comma-separated lists, or pick from categorized ingredient lists
- Browse a full recipe catalog by spirit type
- Search recipes by name, ingredient, or spirit
- View missing ingredients, garnish notes, methods, and estimated measurements
- Save your shelf locally in the browser with `localStorage`
- Responsive layout for desktop and mobile screens

## Tech Stack

- HTML
- CSS
- Vanilla JavaScript
- Static JSON data files

No build tools, packages, or backend server are required.

## Project Structure

```text
buildabuzz/
|-- index.html          # App markup and view containers
|-- styles.css          # Responsive styling and visual design
|-- app.js              # App state, matching logic, rendering, and interactions
|-- recipes.json        # Cocktail recipe data
|-- ingredients.json    # Categorized ingredient data
`-- devnotes.md         # Development notes
```

## Getting Started

Because the app loads local JSON files with `fetch`, run it from a local web server instead of opening `index.html` directly.

### Option 1: Python

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

### Option 2: VS Code Live Server

Open the project folder in VS Code, start the Live Server extension, and open the provided local URL.

## How To Use

1. Open the app in your browser.
2. Add ingredients you have at home.
3. Check the match summary for ready drinks and near matches.
4. Use the match filter to focus on ready recipes or drinks missing only one or two ingredients.
5. Switch to the Recipe Catalog tab to browse or search all recipes.

## Data

The app includes:

- 140 cocktail recipes across spirits like gin, vodka, rum, whiskey, tequila, brandy, bourbon, liqueur, mezcal, cachaca, and wine
- 472 categorized ingredients for shelf building and recipe matching

Recipes and ingredients are stored in JSON files, making the data easy to update or expand.

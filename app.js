let recipes = [];
const minIngredientsForMatches = 1;
const initialRenderCount = 18;
const renderIncrement = 12;
const shelfStorageKey = "build-a-buzz:selected-ingredients";
const aliases = new Map([
  ["whisky", "whiskey"],
  ["burbon", "bourbon"],
  ["bourban", "bourbon"],
  ["rye", "rye whiskey"],
  ["rye whiskey", "rye whiskey"],
  ["light rum", "white rum"],
  ["soda water", "club soda"],
  ["seltzer", "club soda"],
  ["sparkling water", "club soda"],
  ["sugar syrup", "simple syrup"],
  ["agave nectar", "agave syrup"],
  ["coffee liquor", "coffee liqueur"],
  ["kahlua", "coffee liqueur"],
  ["kalhua", "coffee liqueur"],
  ["kaluha", "coffee liqueur"],
  ["kahula", "coffee liqueur"],
  ["cold brew", "espresso"],
  ["cold brew coffee", "espresso"],
  ["iced coffee", "espresso"],
  ["ice coffee", "espresso"],
  ["fresh lemon juice", "lemon juice"],
  ["fresh lime juice", "lime juice"],
  ["triple sec", "orange liqueur"],
  ["cointreau", "orange liqueur"],
  ["curacao", "orange liqueur"],
  ["crown", "crown royal"],
  ["crown apple", "green apple crown"],
  ["apple crown royal", "green apple crown"],
  ["crown blackberry", "blackberry crown"],
  ["crown peach", "peach crown"],
  ["caramel alcohol", "caramel whiskey"],
  ["champagne", "sparkling wine"],
  ["prosecco", "sparkling wine"],
  ["sweet and sour", "lemon juice"],
  ["vermouth", "sweet vermouth"],
  ["bitters", "angostura bitters"],
  ["ginger ale", "ginger beer"],
  ["coke", "cola"],
  ["coca cola", "cola"],
  ["oj", "orange juice"],
  ["cranberry", "cranberry juice"],
  ["grapefruit", "grapefruit juice"],
]);

const state = {
  ingredients: new Set(),
  activeView: "builder",
  activeLiquor: "All",
  activeIngredientGroup: "",
  activeIngredientSubgroup: "",
  showMoreLiquors: false,
  filter: "all",
  search: "",
  lastSelectedIngredient: "",
  visibleMatchCount: initialRenderCount,
  visibleRecipeCount: initialRenderCount,
};

const broadShelfEntries = new Set([
  "juice",
  "liqueur",
  "wine",
]);

let ingredientSections = [];
let ingredientGroups = [];
let ingredientFamilies = {};
let ingredientCategory = new Map();
let knownIngredients = new Set();
let alcoholIngredients = new Set();
let recipeSearchRecords = [];
let recipeLiquorCounts = new Map();
let cachedMatchKey = "";
let cachedMatches = [];
let visibleRecipeLiquors = [];
let overflowRecipeLiquors = [];

const recipeMeasureOverrides = {
  "Aperol Spritz": {
    aperol: "2 oz",
    "sparkling wine": "3 oz",
    "club soda": "1 oz",
  },
  "Bloody Mary": {
    vodka: "1.5 oz",
    "tomato juice": "4 oz",
    "lemon juice": ".5 oz",
    "hot sauce": "2 dashes",
    "worcestershire sauce": "2 dashes",
  },
  "Caipirinha": {
    cachaca: "2 oz",
    lime: "1/2 lime",
    sugar: "2 tsp",
  },
  "Champagne Cocktail": {
    brandy: ".5 oz",
    "sparkling wine": "4 oz",
    "angostura bitters": "2 dashes",
    "sugar cube": "1 cube",
  },
  "Chi Chi": {
    vodka: "2 oz",
    "pineapple juice": "3 oz",
    "cream of coconut": "1 oz",
  },
  "Cuba Libre": {
    "white rum": "2 oz",
    "lime juice": ".5 oz",
    cola: "4 oz",
  },
  "Dark and Stormy": {
    "dark rum": "2 oz",
    "lime juice": ".5 oz",
    "ginger beer": "4 oz",
  },
  "French 75": {
    gin: "1 oz",
    "lemon juice": ".5 oz",
    "simple syrup": ".5 oz",
    "sparkling wine": "3 oz",
  },
  "Gin and Tonic": {
    gin: "2 oz",
    "tonic water": "4 oz",
  },
  Hurricane: {
    "dark rum": "2 oz",
    "white rum": "2 oz",
    "passion fruit syrup": "1 oz",
    "lemon juice": "1 oz",
    grenadine: ".5 oz",
  },
  "Moscow Mule": {
    vodka: "2 oz",
    "lime juice": ".5 oz",
    "ginger beer": "4 oz",
  },
  Painkiller: {
    "dark rum": "2 oz",
    "pineapple juice": "4 oz",
    "orange juice": "1 oz",
    "cream of coconut": "1 oz",
  },
  "Pina Colada": {
    "white rum": "2 oz",
    "pineapple juice": "3 oz",
    "cream of coconut": "1 oz",
  },
  "Ranch Water": {
    tequila: "2 oz",
    "lime juice": ".75 oz",
    "sparkling water": "4 oz",
  },
  Screwdriver: {
    vodka: "2 oz",
    "orange juice": "4 oz",
  },
  "Tequila Sunrise": {
    tequila: "2 oz",
    "orange juice": "4 oz",
    grenadine: ".5 oz",
  },
};

const ingredientInput = document.querySelector("#ingredient-input");
const addIngredientButton = document.querySelector("#add-ingredient-button");
const ingredientCategoryTabs = document.querySelector("#ingredient-category-tabs");
const ingredientOptions = document.querySelector("#ingredient-options");
const ingredientPickerCount = document.querySelector("#ingredient-picker-count");
const selectedIngredients = document.querySelector("#selected-ingredients");
const shelfCount = document.querySelector("#shelf-count");
const clearShelfButton = document.querySelector("#clear-shelf-button");
const drinkResults = document.querySelector("#drink-results");
const matchSummary = document.querySelector("#match-summary");
const matchFilter = document.querySelector("#match-filter");
const spiritTabs = document.querySelector("#spirit-tabs");
const recipeList = document.querySelector("#recipe-list");
const recipeSearch = document.querySelector("#recipe-search");
const viewTabs = document.querySelectorAll("[data-view]");
const viewPanels = document.querySelectorAll("[data-view-panel]");
const bubbleField = document.querySelector(".bubble-field");
const installCard = document.querySelector("#install-card");
const installButton = document.querySelector("#install-button");
const installDismiss = document.querySelector("#install-dismiss");
const appStatus = document.querySelector("#app-status");

let deferredInstallPrompt = null;
let statusMessageTimer = 0;
const installDismissedKey = "build-a-buzz:install-dismissed";

function normalizeIngredient(value) {
  const clean = value.trim().toLowerCase().replace(/\s+/g, " ");
  const aliased = aliases.get(clean) || clean;
  if (knownIngredients.size === 0 || knownIngredients.has(aliased)) return aliased;
  if (ingredientFamilies[aliased] && knownIngredients.has(ingredientFamilies[aliased])) {
    return ingredientFamilies[aliased];
  }
  return closestKnownIngredient(aliased) || aliased;
}

function compactIngredient(value) {
  return value.replace(/[^a-z0-9]/g, "");
}

function boundedEditDistance(source, target, maxDistance = 2) {
  if (Math.abs(source.length - target.length) > maxDistance) return maxDistance + 1;

  let previous = Array.from({ length: target.length + 1 }, (_, index) => index);
  for (let rowIndex = 1; rowIndex <= source.length; rowIndex += 1) {
    const current = [rowIndex];
    let rowMinimum = current[0];

    for (let columnIndex = 1; columnIndex <= target.length; columnIndex += 1) {
      const cost = source[rowIndex - 1] === target[columnIndex - 1] ? 0 : 1;
      const value = Math.min(
        previous[columnIndex] + 1,
        current[columnIndex - 1] + 1,
        previous[columnIndex - 1] + cost,
      );
      current[columnIndex] = value;
      rowMinimum = Math.min(rowMinimum, value);
    }

    if (rowMinimum > maxDistance) return maxDistance + 1;
    previous = current;
  }

  return previous[target.length];
}

function closestKnownIngredient(value) {
  const compactValue = compactIngredient(value);
  if (compactValue.length < 4) return "";

  let bestMatch = "";
  let bestDistance = compactValue.length <= 6 ? 1 : 2;
  knownIngredients.forEach((ingredient) => {
    const distance = boundedEditDistance(compactValue, compactIngredient(ingredient), bestDistance);
    if (distance <= bestDistance) {
      bestMatch = ingredient;
      bestDistance = distance - 1;
    }
  });

  return bestMatch;
}

function shelfKey() {
  return [...state.ingredients].sort().join("|");
}

function invalidateMatches() {
  cachedMatchKey = "";
}

function resetMatchWindow() {
  state.visibleMatchCount = initialRenderCount;
}

function resetRecipeWindow() {
  state.visibleRecipeCount = initialRenderCount;
}

function saveShelf() {
  try {
    localStorage.setItem(
      shelfStorageKey,
      JSON.stringify([...state.ingredients].sort()),
    );
  } catch (error) {
    console.warn("Could not save shelf.", error);
  }
}

function restoreShelf() {
  try {
    const savedIngredients = JSON.parse(localStorage.getItem(shelfStorageKey) || "[]");
    if (!Array.isArray(savedIngredients)) return;

    savedIngredients
      .map(normalizeIngredient)
      .filter(Boolean)
      .filter((ingredient) => !broadShelfEntries.has(ingredient))
      .forEach((ingredient) => state.ingredients.add(ingredient));
  } catch (error) {
    console.warn("Could not restore shelf.", error);
  }
}

function pruneShelf() {
  const beforeCount = state.ingredients.size;
  state.ingredients = new Set(
    [...state.ingredients].filter(
      (ingredient) =>
        knownIngredients.has(ingredient) && !broadShelfEntries.has(ingredient),
    ),
  );

  if (state.ingredients.size !== beforeCount) {
    saveShelf();
  }
}

function focusIngredientInPicker(ingredient) {
  const group = ingredientGroups.find((candidateGroup) =>
    candidateGroup.subgroups.some((subgroup) =>
      subgroup.ingredients.includes(ingredient),
    ),
  );
  const subgroup = group?.subgroups.find((candidateSubgroup) =>
    candidateSubgroup.ingredients.includes(ingredient),
  );

  if (!group || !subgroup) return;
  state.activeIngredientGroup = group.name;
  state.activeIngredientSubgroup = subgroup.name;
}

function addIngredients(value) {
  const beforeCount = state.ingredients.size;
  const addedIngredients = value
    .split(",")
    .map(normalizeIngredient)
    .filter(Boolean)
    .filter((ingredient) => knownIngredients.size === 0 || knownIngredients.has(ingredient))
    .filter((ingredient) => !broadShelfEntries.has(ingredient))
    .filter((ingredient) => !state.ingredients.has(ingredient));

  addedIngredients.forEach((ingredient) => state.ingredients.add(ingredient));
  if (addedIngredients.length > 0) {
    state.lastSelectedIngredient = addedIngredients[addedIngredients.length - 1];
    resetMatchWindow();
    focusIngredientInPicker(addedIngredients[addedIngredients.length - 1]);
    invalidateMatches();
    saveShelf();
  }

  ingredientInput.value = "";
  renderBuilder();
  if (state.ingredients.size > beforeCount) {
    popFizz(addIngredientButton);
  }
}

function removeIngredient(ingredient) {
  state.ingredients.delete(ingredient);
  resetMatchWindow();
  invalidateMatches();
  saveShelf();
  renderBuilder();
}

function toggleIngredient(ingredient) {
  if (state.ingredients.has(ingredient)) {
    state.ingredients.delete(ingredient);
    if (state.lastSelectedIngredient === ingredient) state.lastSelectedIngredient = "";
  } else {
    state.ingredients.add(ingredient);
    state.lastSelectedIngredient = ingredient;
    popFizz(ingredientOptions);
  }
  resetMatchWindow();
  invalidateMatches();
  saveShelf();
  renderBuilder();
}

function hasIngredient(ingredient) {
  if (state.ingredients.has(ingredient)) return true;

  const familyMatches = {
    "sparkling water": "club soda",
  };

  if (state.ingredients.has(familyMatches[ingredient])) return true;

  const broadFamilies = new Set([
    "brandy",
    "juice",
    "liqueur",
    "rum",
    "tequila",
    "vodka",
    "whiskey",
    "wine",
  ]);

  return [...state.ingredients].some((ownedIngredient) => {
    const ownedFamily = ingredientFamilies[ownedIngredient];
    const neededFamily = ingredientFamilies[ingredient];

    if (broadFamilies.has(ownedFamily) || broadFamilies.has(neededFamily)) {
      return false;
    }

    return (
      (ownedFamily && ownedFamily === ingredient) ||
      (ownedFamily && familyMatches[ingredient] && ownedFamily === familyMatches[ingredient]) ||
      (neededFamily && neededFamily === ownedIngredient)
    );
  });
}

function recipeMatch(recipe) {
  const missing = recipe.ingredients.filter(
    (ingredient) => !hasIngredient(ingredient),
  );
  const have = recipe.ingredients.filter((ingredient) =>
    hasIngredient(ingredient),
  );
  const baseAlcohols = recipe.ingredients.filter((ingredient) =>
    alcoholIngredients.has(ingredient),
  );
  const baseAlcoholMissing = baseAlcohols.length > 0 && baseAlcohols.every(
    (ingredient) => !hasIngredient(ingredient),
  );
  const score = have.length / recipe.ingredients.length;
  return { recipe, missing, have, baseAlcoholMissing, score };
}

function getRecipeMatches() {
  const key = shelfKey();
  if (cachedMatchKey !== key) {
    cachedMatches = recipes.map(recipeMatch);
    cachedMatchKey = key;
  }
  return cachedMatches;
}

function visibleMatches() {
  if (state.ingredients.size < minIngredientsForMatches) return [];

  return getRecipeMatches()
    .filter((match) => {
      if (state.filter === "ready") return match.missing.length === 0;
      if (state.filter === "near") {
        return match.missing.length > 0 && match.missing.length <= 2;
      }
      return match.have.length > 0;
    })
    .sort((a, b) => {
      if (a.baseAlcoholMissing !== b.baseAlcoholMissing) {
        return a.baseAlcoholMissing ? 1 : -1;
      }
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      if (b.have.length !== a.have.length) {
        return b.have.length - a.have.length;
      }
      if (a.missing.length !== b.missing.length) {
        return a.missing.length - b.missing.length;
      }
      return a.recipe.name.localeCompare(b.recipe.name);
    });
}

function countSelectedIngredients(ingredients) {
  return ingredients.filter((ingredient) => state.ingredients.has(ingredient)).length;
}

function countSelectedInGroup(group) {
  return group.subgroups.reduce(
    (total, subgroup) => total + countSelectedIngredients(subgroup.ingredients),
    0,
  );
}

function renderIngredientOption(ingredient) {
  const checked = state.ingredients.has(ingredient);
  const justSelected = checked && state.lastSelectedIngredient === ingredient;
  const option = document.createElement("label");
  option.className = `ingredient-option${checked ? " selected" : ""}${justSelected ? " just-selected" : ""}`;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = checked;
  checkbox.addEventListener("change", () => toggleIngredient(ingredient));

  const checkmark = document.createElement("span");
  checkmark.className = "ingredient-check";
  checkmark.textContent = checked ? "Yes" : "";
  checkmark.setAttribute("aria-hidden", "true");

  const name = document.createElement("span");
  name.textContent = titleCase(ingredient);

  option.append(checkbox, checkmark, name);
  return option;
}

function renderIngredientPicker() {
  const activeGroup = ingredientGroups.find(
    (group) => group.name === state.activeIngredientGroup,
  );
  const activeSubgroup = activeGroup?.subgroups.find(
    (subgroup) => subgroup.name === state.activeIngredientSubgroup,
  );

  ingredientPickerCount.textContent =
    state.ingredients.size === 0
      ? "0 selected"
      : `${state.ingredients.size} selected`;

  const tabsFragment = document.createDocumentFragment();
  ingredientGroups.forEach((group) => {
    const selectedInGroup = countSelectedInGroup(group);
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = `ingredient-tab${group.name === activeGroup?.name ? " active" : ""}`;
    tab.setAttribute("aria-pressed", group.name === activeGroup?.name);
    tab.textContent =
      selectedInGroup === 0
        ? group.name
        : `${group.name} (${selectedInGroup})`;
    tab.addEventListener("click", () => {
      state.activeIngredientGroup = group.name;
      state.activeIngredientSubgroup = "";
      renderIngredientPicker();
    });
    tabsFragment.append(tab);
  });
  ingredientCategoryTabs.replaceChildren(tabsFragment);

  if (!activeGroup) {
    ingredientOptions.classList.add("collapsed");
    ingredientOptions.innerHTML = `
      <div class="picker-empty">
        Choose a group above, then pick a smaller shelf section.
      </div>
    `;
    return;
  }

  if (!activeSubgroup) {
    ingredientOptions.classList.add("collapsed");
    const subgroupGrid = document.createElement("div");
    subgroupGrid.className = "subgroup-grid";

    activeGroup.subgroups.forEach((subgroup) => {
      const selectedInSubgroup = countSelectedIngredients(subgroup.ingredients);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "subgroup-card";
      button.innerHTML = `
        <span>${subgroup.name}</span>
        <strong>${subgroup.ingredients.length} item${subgroup.ingredients.length === 1 ? "" : "s"}${selectedInSubgroup ? ` - ${selectedInSubgroup} selected` : ""}</strong>
      `;
      button.addEventListener("click", () => {
        state.activeIngredientSubgroup = subgroup.name;
        renderIngredientPicker();
      });
      subgroupGrid.append(button);
    });

    ingredientOptions.replaceChildren(subgroupGrid);
    return;
  }

  ingredientOptions.classList.remove("collapsed");
  const heading = document.createElement("div");
  heading.className = "subgroup-heading";
  heading.innerHTML = `
    <button type="button" class="subgroup-back">Back to ${activeGroup.name}</button>
    <strong>${activeSubgroup.name}</strong>
  `;
  heading.querySelector("button").addEventListener("click", () => {
    state.activeIngredientSubgroup = "";
    renderIngredientPicker();
  });
  const optionsFragment = document.createDocumentFragment();
  optionsFragment.append(heading);

  activeSubgroup.ingredients.forEach((ingredient) => {
    optionsFragment.append(renderIngredientOption(ingredient));
  });
  ingredientOptions.replaceChildren(optionsFragment);
}

function renderShelf() {
  selectedIngredients.classList.toggle("empty-state", state.ingredients.size === 0);
  shelfCount.textContent =
    state.ingredients.size === 0
      ? "No ingredients yet"
      : `${state.ingredients.size} ingredient${state.ingredients.size === 1 ? "" : "s"}`;

  if (state.ingredients.size === 0) {
    selectedIngredients.textContent = "Add ingredients to start matching drinks.";
    return;
  }

  selectedIngredients.classList.remove("empty-state");
  const shelfFragment = document.createDocumentFragment();
  const grouped = [...state.ingredients].sort().reduce((sections, ingredient) => {
    const category = ingredientCategory.get(ingredient) || "Extras";
    if (!sections.has(category)) sections.set(category, []);
    sections.get(category).push(ingredient);
    return sections;
  }, new Map());

  ingredientSections
    .filter((section) => grouped.has(section.name))
    .forEach((section) => {
      const shelfSection = document.createElement("section");
      shelfSection.className = "shelf-section";

      const heading = document.createElement("h3");
      heading.textContent = section.name;
      shelfSection.append(heading);

      const chips = document.createElement("div");
      chips.className = "chip-group";

      grouped.get(section.name).forEach((ingredient) => {
        chips.append(createShelfChip(ingredient));
      });

      shelfSection.append(chips);
      shelfFragment.append(shelfSection);
    });
  selectedIngredients.replaceChildren(shelfFragment);
}

function createShelfChip(ingredient) {
  const chip = document.createElement("span");
  chip.className = `chip${state.lastSelectedIngredient === ingredient ? " just-selected" : ""}`;
  chip.innerHTML = `<span>${titleCase(ingredient)}</span>`;

  const remove = document.createElement("button");
  remove.type = "button";
  remove.setAttribute("aria-label", `Remove ${ingredient}`);
  remove.textContent = "x";
  remove.addEventListener("click", () => removeIngredient(ingredient));
  chip.append(remove);
  return chip;
}

function getIngredientAmount(recipe, ingredient) {
  const override = recipeMeasureOverrides[recipe.name]?.[ingredient];
  if (override) return override;

  if (ingredient.includes("bitters")) return "2 dashes";
  if (ingredient === "egg white") return "1 egg white";
  if (ingredient === "sugar cube") return "1 cube";
  if (ingredient === "sugar") return "2 tsp";
  if (ingredient === "mint") return "6 leaves";
  if (ingredient === "lime") return "1/2 lime";
  if (ingredient === "cream") return "1 oz";
  if (ingredient === "espresso") return "1 oz";
  if (ingredient === "olive brine") return ".5 oz";
  if (ingredient === "hot sauce" || ingredient === "worcestershire sauce") return "2 dashes";
  const category = ingredientCategory.get(ingredient);
  if (category === "Soda") return "Top";
  if (category === "Juice") return ".75 oz";
  if (category === "Syrups") return ".5 oz";
  if (category === "Wine") return "3 oz";
  if (category === "Vermouth") return "1 oz";
  if (category === "Liqueurs") return ".75 oz";
  if (ingredient.includes("vermouth")) return "1 oz";
  if (ingredient.includes("liqueur") || ingredient.includes("creme")) return ".75 oz";
  return "2 oz";
}

function recipeIngredientLabel(recipe, ingredient) {
  return `${getIngredientAmount(recipe, ingredient)} ${titleCase(ingredient)}`;
}

function showView(view, options = {}) {
  state.activeView = view;
  if (view === "recipes") {
    state.activeLiquor = "All";
    state.search = "";
    resetRecipeWindow();
    if (recipeSearch) recipeSearch.value = "";
    renderTabs();
    renderRecipes();
  }

  if (view === "builder") {
    resetMatchWindow();
  }

  viewTabs.forEach((tab) => {
    const isActive = tab.dataset.view === view;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-pressed", isActive);
  });

  viewPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.viewPanel === view);
  });

  if (!options.skipUrlUpdate && window.history?.replaceState) {
    const url = new URL(window.location.href);
    if (view === "recipes") {
      url.searchParams.set("view", "recipes");
    } else {
      url.searchParams.delete("view");
    }
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }
}

function getInitialView() {
  return new URLSearchParams(window.location.search).get("view") === "recipes"
    ? "recipes"
    : "builder";
}

function isInstalledApp() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
}

function isIosSafari() {
  const platform = navigator.platform || "";
  const userAgent = navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/.test(platform) || (platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return isIos && /Safari/.test(userAgent) && !/CriOS|FxiOS|EdgiOS/.test(userAgent);
}

function wasInstallDismissed() {
  try {
    return localStorage.getItem(installDismissedKey) === "true";
  } catch (error) {
    return false;
  }
}

function setInstallDismissed() {
  try {
    localStorage.setItem(installDismissedKey, "true");
  } catch (error) {
    console.warn("Could not save install preference.", error);
  }
}

function updateInstallCard() {
  if (!installCard || isInstalledApp() || wasInstallDismissed()) {
    if (installCard) installCard.hidden = true;
    return;
  }

  const canPrompt = Boolean(deferredInstallPrompt);
  const canGuideIos = isIosSafari();
  installCard.hidden = !(canPrompt || canGuideIos);
  if (installButton) {
    installButton.textContent = canPrompt ? "Install App" : "Add to Home Screen";
  }
}

function showStatusMessage(message) {
  if (!appStatus) return;
  window.clearTimeout(statusMessageTimer);
  appStatus.textContent = message;
  appStatus.classList.add("visible");
  statusMessageTimer = window.setTimeout(() => {
    appStatus.classList.remove("visible");
  }, 3600);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;

  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
      if (registration.waiting) showStatusMessage("A fresh version is ready for your next launch.");

      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            showStatusMessage("Build a Buzz updated and is ready offline.");
          }
        });
      });
    } catch (error) {
      console.warn("Service worker registration failed.", error);
    }
  });
}

function initPwa() {
  document.body.classList.toggle("is-installed-app", isInstalledApp());
  registerServiceWorker();
  updateInstallCard();

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    updateInstallCard();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    document.body.classList.add("is-installed-app");
    if (installCard) installCard.hidden = true;
    showStatusMessage("Installed. Build a Buzz now works like an app.");
  });

  const displayModeQuery = window.matchMedia("(display-mode: standalone)");
  const onDisplayModeChange = (event) => {
    document.body.classList.toggle("is-installed-app", event.matches);
    updateInstallCard();
  };
  if (displayModeQuery.addEventListener) {
    displayModeQuery.addEventListener("change", onDisplayModeChange);
  } else if (displayModeQuery.addListener) {
    displayModeQuery.addListener(onDisplayModeChange);
  }
}

function renderSummary(matches) {
  if (state.ingredients.size < minIngredientsForMatches) {
    matchSummary.innerHTML = `
      <div class="summary-item"><strong>${state.ingredients.size}/${minIngredientsForMatches}</strong><span>Shelf items added</span></div>
      <div class="summary-item"><strong>-</strong><span>Add an item to match</span></div>
      <div class="summary-item"><strong>${recipes.length}</strong><span>Recipes in catalog</span></div>
    `;
    return;
  }

  const allMatches = getRecipeMatches();
  const ready = allMatches.filter((match) => match.missing.length === 0).length;
  const near = allMatches
    .filter((match) => match.missing.length > 0 && match.missing.length <= 2)
    .length;
  const liquors = new Set(
    allMatches
      .filter((match) => match.missing.length === 0)
      .map((match) => match.recipe.liquor),
  ).size;

  matchSummary.innerHTML = `
    <div class="summary-item"><strong>${ready}</strong><span>Ready now</span></div>
    <div class="summary-item"><strong>${near}</strong><span>Close recipes</span></div>
    <div class="summary-item"><strong>${liquors}</strong><span>Spirit types ready</span></div>
  `;
}

function renderMatches() {
  const matches = visibleMatches();
  renderSummary(matches);
  const visibleMatchesBatch = matches.slice(0, state.visibleMatchCount);

  if (state.ingredients.size < minIngredientsForMatches) {
    drinkResults.innerHTML = `
      <div class="drink-card empty-card">
        <h3>Build your shelf first</h3>
        <p>Add at least ${minIngredientsForMatches} ingredient. Then we will show drinks you can make or almost make.</p>
      </div>
    `;
    return;
  }

  if (matches.length === 0) {
    drinkResults.innerHTML = `<div class="drink-card"><h3>No matches yet</h3><p>Add another mixer, citrus, syrup, liqueur, or base spirit.</p></div>`;
    return;
  }

  const matchesFragment = document.createDocumentFragment();
  visibleMatchesBatch.forEach((match, index) => {
    const status = match.missing.length === 0 ? "ready" : match.missing.length <= 2 ? "near" : "locked";
    const label = status === "ready" ? "Ready" : `Missing ${match.missing.length}`;
    const missingText =
      match.missing.length === 0
        ? "You have every listed ingredient."
        : `Missing: ${match.missing.map(titleCase).join(", ")}`;
    const card = document.createElement("article");
    card.className = `drink-card ${status}`;
    card.style.setProperty("--card-index", index);
    card.innerHTML = `
      <div class="card-top">
        <div>
          <h3>${match.recipe.name}</h3>
          <p>${match.recipe.liquor} - ${match.have.length}/${match.recipe.ingredients.length} ingredients matched</p>
        </div>
        <span class="badge ${status}">${label}</span>
      </div>
      <div class="ingredient-list">
        ${match.recipe.ingredients
          .map((ingredient) => {
            const hasIt = hasIngredient(ingredient);
            return `<span class="mini-chip ${hasIt ? "have" : "missing"}">${hasIt ? "Have" : "Need"}: ${recipeIngredientLabel(match.recipe, ingredient)}</span>`;
          })
          .join("")}
      </div>
      <p class="missing-note ${status}">${missingText}</p>
      <p class="method">${match.recipe.method}</p>
    `;
    matchesFragment.append(card);
  });

  if (state.visibleMatchCount < matches.length) {
    const loader = document.createElement("div");
    loader.className = "scroll-loader";
    loader.textContent = `${matches.length - state.visibleMatchCount} more drinks`;
    matchesFragment.append(loader);
  }
  drinkResults.replaceChildren(matchesFragment);
}

function renderTabs() {
  if (state.activeView !== "recipes") return;

  const visibleLiquors = state.showMoreLiquors
    ? ["All", ...overflowRecipeLiquors]
    : ["All", ...visibleRecipeLiquors];

  const tabsFragment = document.createDocumentFragment();
  visibleLiquors.forEach((liquor) => {
    const count =
      liquor === "All"
        ? recipes.length
        : recipeLiquorCounts.get(liquor);
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = `recipe-tab${state.activeLiquor === liquor ? " active" : ""}`;
    tab.textContent = `${liquor} (${count})`;
    tab.addEventListener("click", () => {
      state.activeLiquor = liquor;
      resetRecipeWindow();
      renderRecipes();
      renderTabs();
    });
    tabsFragment.append(tab);
  });

  if (overflowRecipeLiquors.length > 0) {
    const moreTab = document.createElement("button");
    moreTab.type = "button";
    moreTab.className = `recipe-tab recipe-tabs-more${state.showMoreLiquors ? " active" : ""}`;
    moreTab.textContent = state.showMoreLiquors
      ? "Main"
      : `More (${overflowRecipeLiquors.length})`;
    moreTab.addEventListener("click", () => {
      state.showMoreLiquors = !state.showMoreLiquors;
      resetRecipeWindow();
      if (
        (state.showMoreLiquors && visibleRecipeLiquors.includes(state.activeLiquor)) ||
        (!state.showMoreLiquors && overflowRecipeLiquors.includes(state.activeLiquor))
      ) {
        state.activeLiquor = "All";
      }
      renderRecipes();
      spiritTabs.classList.add("sliding");
      renderTabs();
      requestAnimationFrame(() => {
        spiritTabs.scrollTo({
          left: state.showMoreLiquors ? spiritTabs.scrollWidth : 0,
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
      });
      window.setTimeout(() => spiritTabs.classList.remove("sliding"), 320);
    });
    tabsFragment.append(moreTab);
  }

  spiritTabs.replaceChildren(tabsFragment);
}

function renderRecipes() {
  if (state.activeView !== "recipes") return;

  const query = state.search.trim().toLowerCase();
  const filtered = recipeSearchRecords
    .filter(({ recipe, searchText }) => {
      const inLiquor = state.activeLiquor === "All" || recipe.liquor === state.activeLiquor;
      const inSearch = !query || searchText.includes(query);
      return inLiquor && inSearch;
    })
    .map(({ recipe }) => recipe)
    .sort((a, b) => a.name.localeCompare(b.name));
  const visibleRecipesBatch = filtered.slice(0, state.visibleRecipeCount);

  if (filtered.length === 0) {
    recipeList.innerHTML = `<div class="recipe-card"><h3>No recipes found</h3><p>Try another spirit tab or search term.</p></div>`;
    return;
  }

  const countCard = document.createElement("div");
  countCard.className = "recipe-count-card";
  countCard.textContent =
    state.visibleRecipeCount >= filtered.length
      ? `${filtered.length} recipe${filtered.length === 1 ? "" : "s"} shown`
      : `Showing ${visibleRecipesBatch.length} of ${filtered.length} recipes`;
  const recipeFragment = document.createDocumentFragment();
  recipeFragment.append(countCard);

  visibleRecipesBatch.forEach((recipe, index) => {
    const card = document.createElement("article");
    card.className = "recipe-card";
    card.style.setProperty("--card-index", index);
    card.innerHTML = `
      <h3>${recipe.name}</h3>
      <p class="recipe-meta">${recipe.liquor}</p>
      <div class="ingredient-list">
        ${recipe.ingredients
          .map((ingredient) => `<span class="mini-chip">${recipeIngredientLabel(recipe, ingredient)}</span>`)
          .join("")}
      </div>
      <p class="recipe-garnish">Garnish: ${recipe.garnish}</p>
      <p class="method recipe-method">${recipe.method}</p>
    `;
    recipeFragment.append(card);
  });

  if (state.visibleRecipeCount < filtered.length) {
    const loader = document.createElement("div");
    loader.className = "recipe-count-card scroll-loader";
    loader.textContent = `${filtered.length - state.visibleRecipeCount} more recipes`;
    recipeFragment.append(loader);
  }
  recipeList.replaceChildren(recipeFragment);
}

function loadMoreMatchesIfNeeded() {
  if (state.activeView !== "builder" || state.ingredients.size < minIngredientsForMatches) return;
  const nearPageBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 460;
  if (!nearPageBottom) return;

  const matchCount = visibleMatches().length;
  if (state.visibleMatchCount >= matchCount) return;
  state.visibleMatchCount = Math.min(state.visibleMatchCount + renderIncrement, matchCount);
  renderMatches();
}

function loadMoreRecipesIfNeeded() {
  if (state.activeView !== "recipes") return;
  const nearListBottom =
    recipeList.scrollTop + recipeList.clientHeight >= recipeList.scrollHeight - 360;
  if (!nearListBottom) return;

  const query = state.search.trim().toLowerCase();
  const recipeCount = recipeSearchRecords.filter(({ recipe, searchText }) => {
    const inLiquor = state.activeLiquor === "All" || recipe.liquor === state.activeLiquor;
    const inSearch = !query || searchText.includes(query);
    return inLiquor && inSearch;
  }).length;

  if (state.visibleRecipeCount >= recipeCount) return;
  state.visibleRecipeCount = Math.min(state.visibleRecipeCount + renderIncrement, recipeCount);
  renderRecipes();
}

function throttleWithFrame(callback) {
  let queued = false;
  return () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      callback();
    });
  };
}

function titleCase(value) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isCompactViewport() {
  return window.matchMedia("(max-width: 720px), (hover: none) and (pointer: coarse)").matches;
}

function createBubbles() {
  if (!bubbleField || prefersReducedMotion()) return;

  const compactViewport = isCompactViewport();
  const bubbleCount = compactViewport ? 7 : 16;
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < bubbleCount; index += 1) {
    const bubble = document.createElement("span");
    bubble.className = "bubble";
    bubble.style.setProperty("--bubble-left", `${Math.random() * 100}%`);
    bubble.style.setProperty("--bubble-size", `${5 + Math.random() * (compactViewport ? 14 : 24)}px`);
    bubble.style.setProperty("--bubble-speed", `${14 + Math.random() * (compactViewport ? 26 : 20)}s`);
    bubble.style.setProperty("--bubble-delay", `${Math.random() * -32}s`);
    const drift = -34 + Math.random() * 68;
    bubble.style.setProperty("--bubble-drift", `${drift}px`);
    bubble.style.setProperty("--bubble-drift-end", `${drift * -0.45}px`);
    bubble.style.setProperty("--bubble-opacity", `${0.1 + Math.random() * 0.2}`);
    fragment.append(bubble);
  }

  bubbleField.append(fragment);
}

function popFizz(target) {
  if (prefersReducedMotion() || !target) return;

  const rect = target.getBoundingClientRect();
  const fizz = document.createElement("span");
  fizz.className = "fizz-pop";
  fizz.style.setProperty("--x", `${rect.left + rect.width / 2}px`);
  fizz.style.setProperty("--y", `${rect.top + rect.height / 2}px`);
  document.body.append(fizz);
  fizz.addEventListener("animationend", () => fizz.remove(), { once: true });
}

async function loadData() {
  const [recipesResponse, ingredientsResponse] = await Promise.all([
    fetch("recipes.json"),
    fetch("ingredients.json"),
  ]);

  if (!recipesResponse.ok || !ingredientsResponse.ok) {
    throw new Error("Could not load recipe or ingredient data.");
  }

  recipes = await recipesResponse.json();
  const ingredientData = await ingredientsResponse.json();
  ingredientSections = ingredientData.sections || [];
  ingredientGroups = ingredientData.groups || ingredientSections.map((section) => ({
    name: section.name,
    subgroups: [section],
  }));
  ingredientFamilies = ingredientData.families || {};
  ingredientCategory = new Map(
    ingredientSections.flatMap((section) =>
      section.ingredients.map((ingredient) => [ingredient, section.name]),
    ),
  );
  knownIngredients = new Set([
    ...ingredientCategory.keys(),
    ...recipes.flatMap((recipe) => recipe.ingredients),
  ]);
  alcoholIngredients = new Set(
    ingredientSections
      .filter((section) =>
        ["Base Spirits", "Flavored Spirits", "Liqueurs", "Vermouth", "Wine"].includes(section.name),
      )
      .flatMap((section) => section.ingredients),
  );
  recipeSearchRecords = recipes.map((recipe) => ({
    recipe,
    searchText: `${recipe.name} ${recipe.ingredients.join(" ")} ${recipe.liquor}`.toLowerCase(),
  }));
  recipeLiquorCounts = recipes.reduce((counts, recipe) => {
    counts.set(recipe.liquor, (counts.get(recipe.liquor) || 0) + 1);
    return counts;
  }, new Map());
  visibleRecipeLiquors = ["Gin", "Vodka", "Rum", "Whiskey", "Brandy", "Tequila", "Bourbon"]
    .filter((liquor) => recipeLiquorCounts.has(liquor));
  overflowRecipeLiquors = [...recipeLiquorCounts.keys()]
    .filter((liquor) => !visibleRecipeLiquors.includes(liquor))
    .sort((a, b) => {
      const countDiff = recipeLiquorCounts.get(b) - recipeLiquorCounts.get(a);
      return countDiff || a.localeCompare(b);
    });
  restoreShelf();
  pruneShelf();
}

function showDataLoadError() {
  const message = `
    <div class="recipe-card">
      <h3>Data could not load</h3>
      <p>If you opened this file directly, run it from a local web server so the JSON files can be fetched.</p>
    </div>
  `;
  ingredientOptions.innerHTML = message;
  drinkResults.innerHTML = message;
  recipeList.innerHTML = message;
}

function render() {
  renderBuilder();
  if (state.activeView === "recipes") {
    renderTabs();
    renderRecipes();
  }
}

function renderBuilder() {
  renderIngredientPicker();
  renderShelf();
  renderMatches();
  state.lastSelectedIngredient = "";
}

async function init() {
  createBubbles();
  initPwa();
  const initialView = getInitialView();
  showView("builder", { skipUrlUpdate: true });

  try {
    await loadData();
    render();
    if (initialView === "recipes") showView("recipes", { skipUrlUpdate: true });
  } catch (error) {
    console.error(error);
    showDataLoadError();
  }
}

addIngredientButton.addEventListener("click", () => addIngredients(ingredientInput.value));
ingredientInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addIngredients(ingredientInput.value);
});

clearShelfButton.addEventListener("click", () => {
  state.ingredients.clear();
  state.lastSelectedIngredient = "";
  resetMatchWindow();
  invalidateMatches();
  saveShelf();
  renderBuilder();
});

matchFilter.addEventListener("change", (event) => {
  state.filter = event.target.value;
  resetMatchWindow();
  renderMatches();
});

recipeSearch.addEventListener("input", (event) => {
  state.search = event.target.value;
  resetRecipeWindow();
  renderRecipes();
});

viewTabs.forEach((tab) => {
  tab.addEventListener("click", () => showView(tab.dataset.view));
});

if (installButton) {
  installButton.addEventListener("click", async () => {
    if (!deferredInstallPrompt) {
      showStatusMessage("On iPhone or iPad, use Share, then Add to Home Screen.");
      return;
    }

    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (choice.outcome === "accepted") {
      if (installCard) installCard.hidden = true;
    } else {
      updateInstallCard();
    }
  });
}

if (installDismiss) {
  installDismiss.addEventListener("click", () => {
    setInstallDismissed();
    updateInstallCard();
  });
}

window.addEventListener("scroll", throttleWithFrame(loadMoreMatchesIfNeeded), { passive: true });
recipeList.addEventListener("scroll", throttleWithFrame(loadMoreRecipesIfNeeded), { passive: true });

init();

# Code Challenge

Our resturaunt is launching tomorrow, but we haven't been able to finish our website! Can you help us?

We really need to get our search functionality finished, we've got an input field ready, but we need to complete the search functionality. Given an input string, it should return matching dishes.

As a bonus, we'd really like to have a wishlist feature, where users can add (and remove) dishes. They should be able to view this list somewhere.

## What we want to see

- We're more interested in your thought process, rather than finished production code.
- If you need a reminder on a certain syntax, it's fine to ask the screener, or use your preferreed search engine for a reminder.
- It's good to ask questions! If there's anything at all you're not sure about, your screener will be happy to help.


## Cloning the Repository

```
git clone https://github.com/ReDI-School/web-circle-excercise.git
```

## Running the project

To run this project, you need to first download and install all the dependencies.

```
 npm install
```

Then, you can run your development server and access your application via browser (default [http://localhost:5173/](http://localhost:5173/)).

```
  npm run dev
```

---

## Search feature: what I changed and why

### The problems in the original code

**`SearchField.jsx`**
- `onChange={setSearchTerm(handleSearch)}` called `setSearchTerm` **during render** instead of passing a function. That causes an infinite re-render loop. `onChange` must receive a function, e.g. `onChange={(e) => ...}`.
- `searchTerm.filter(...)` tried to call `.filter` on a **string**, which crashes. `.filter` only exists on arrays.
- The search term was stored **inside** `SearchField`, so `RestaurantView` (which owns the `dishes` list) never knew what the user typed.

**`RestaurantView.jsx`**
- The API URL was always `search.php?s=` with no search term, so it always returned the same results.
- `useEffect(debouncedEffectHook, [debouncedEffectHook])` only ran once, because `debouncedEffectHook` never changes. Typing never triggered a new fetch.
- The cleanup function returned from the debounced callback was never used by React, so the "stale data" protection didn't work.

### The fix

**1. Lifting state up.** The search state now lives in the parent (`RestaurantView`). `SearchField` is a simple **controlled input**: it receives `value` and `onChange` as props and has no state of its own.

```jsx
const SearchField = ({ value, onChange }) => (
  <input value={value} onChange={(e) => onChange(e.target.value)} />
);
```

**2. Two states: one for the UI, one for the API.**

```js
const [searchTerm, setSearchTerm] = useState(""); // text in the box (updates on every keystroke)
const [query, setQuery] = useState("");           // text sent to the API (updates after a pause)
```

They hold the same text but update at **different times**:

| time  | typed  | `searchTerm` | `query` |
|-------|--------|--------------|---------|
| 0ms   | p      | "p"          | ""      |
| 150ms | pi     | "pi"         | ""      |
| 300ms | pie    | "pie"        | ""      |
| 800ms | (stop) | "pie"        | "pie"   |

Why not just one state?
- If it updates on every keystroke, the API is called on every letter (7 requests for "chicken").
- If it updates only after the debounce, the input box lags or loses letters, because a controlled input can only show what's in state.

**3. Debouncing with `useDebouncedCallback`.**

```js
const debouncedSetQuery = useDebouncedCallback((value) => setQuery(value), 500);

const handleSearchChange = (value) => {
  setSearchTerm(value);     // instant: the input box stays responsive
  debouncedSetQuery(value); // delayed: only fires after 500ms without typing
};
```

`useDebouncedCallback(fn, wait)` returns a new function. Each call restarts a 500ms timer, and `fn` only runs when the timer finishes (with the last value). Think of an elevator door that waits until nobody has walked in for a while.

**4. Fetching in `useEffect` when `query` changes.**

```js
useEffect(() => {
  let currentEffect = true;

  fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`)
    .then((res) => (res.ok ? res.json() : { meals: null }))
    .then((result) => {
      if (!currentEffect) return;     // ignore answers from old searches
      setDishes(result.meals ?? []);  // API returns null when nothing matches
    })
    .catch(() => { if (currentEffect) setDishes([]); });

  return () => { currentEffect = false; }; // cleanup: mark this request as outdated
}, [query]);
```

- `[query]` means the effect runs again every time the debounced query changes.
- `encodeURIComponent` makes text like `"fish pie"` safe to put in a URL.
- The **cleanup** runs before the next effect. It prevents "stale data", where a slow old response (e.g. "pizza") arrives after a newer one ("burger") and overwrites it.

### Data flow

```
type "pie" ─► SearchField ─► onChange("pie") ─► handleSearchChange
                                                  ├─ setSearchTerm("pie")  → input updates now
                                                  └─ debouncedSetQuery("pie")
                                                         └─ 500ms later → setQuery("pie")
                                                                └─ useEffect([query]) → fetch → setDishes → cards render
```

Data flows **down** as props (`value`, `dish`), and events flow **up** through callback props (`onChange`).

### How to debug it

- **Console (F12):** add temporary `console.log` lines to see each step, e.g. `console.log("[input] typed:", value)` in `handleSearchChange`, `console.log("[debounce] fired:", value)` in the debounced callback, and `console.log("[effect] fetching for:", query)` in the effect. Remove them when done.
- **Network tab:** typing "chicken" quickly should produce only **one** `search.php?s=chicken` request.
- **React DevTools** (Components tab → `RestaurantView`): watch `searchTerm` change on every letter and `query` change only after a pause.
- **Breakpoints:** add `debugger;` inside the effect (with DevTools open), or click a line number in the Sources tab. Hover over variables and step through with F10.
- **Note:** `<React.StrictMode>` in `main.jsx` runs effects **twice** on first load in development. Seeing two fetches at startup is normal.

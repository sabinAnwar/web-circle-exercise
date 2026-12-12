import { useEffect, useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import MenuItem from "../components/MenuItem/MenuItem.jsx";
import styles from "./RestaurantView.module.css";
import NavBar from "../components/NavBar/NavBar.jsx";
import SearchField from "../components/SearchField/SearchField.jsx";

const RestaurantView = () => {
  const [dishes, setDishes] = useState([]);

  // Two pieces of state:
  // - searchTerm: what is in the input RIGHT NOW (updates on every keystroke, so typing feels instant)
  // - query:      what we actually search the API for (updates only after the user pauses typing)
  const [searchTerm, setSearchTerm] = useState("");
  const [query, setQuery] = useState("");

  // STEP 1: useDebouncedCallback(fn, wait)
  // It returns a NEW function. Every time you call it, it restarts a 500ms timer.
  // Only when 500ms pass with no new call does `fn` actually run (with the LAST arguments).
  const debouncedSetQuery = useDebouncedCallback((value) => {
    setQuery(value);
  }, 500);

  // STEP 2: runs on every keystroke
  const handleSearchChange = (value) => {
    setSearchTerm(value); 
    debouncedSetQuery(value);
  };

  // STEP 3: fetch whenever `query` changes (i.e. after the debounce fires)
  useEffect(() => {
    let currentEffect = true;

    fetch(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`,
    )
      .then((res) => {
        if (!res.ok) {
          return { meals: null };
        }
        return res.json();
      })
      .then((result) => {
        if (!currentEffect) {
          console.log("[effect] ignored stale result for:", query);
          return;
        }
        // result.meals is null when nothing matches, so fall back to an empty array
        setDishes(result.meals ?? []);
      })
      .catch((error) => {
        console.error("[effect] fetch failed:", error);
        if (!currentEffect) {
          return;
        }
        setDishes([]);
      });

    // Cleanup: React calls this BEFORE running the effect again (when `query` changes).
    // It marks the old request as outdated, so a slow old response can't overwrite newer results.
    return () => {
      currentEffect = false;
    };
  }, [query]);

  return (
    <>
      <NavBar>
        <h1>ReDI React Restaurant</h1>
        <SearchField value={searchTerm} onChange={handleSearchChange} />
      </NavBar>

      <div className={styles.restaurantWrapper}>
        <div className={styles.menu}>
          {dishes.length > 0 ? (
            dishes.map((dish) => <MenuItem dish={dish} key={dish.idMeal} />)
          ) : (
            <p>No dishes found :(</p>
          )}
        </div>
      </div>
    </>
  );
};

export default RestaurantView;

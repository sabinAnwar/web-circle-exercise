import styles from "./SearchField.module.css";

// The search term lives in the parent (RestaurantView).
const SearchField = ({ value, onChange }) => {
  return (
    <div className={styles.wrapper}>
      <input
        placeholder="Filter dishes..."
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
};

export default SearchField;

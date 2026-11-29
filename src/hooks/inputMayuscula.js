import { useState } from "react";

export default function useUppercaseInput(initialValue = "", options = {}) {
  const {
    trimSpaces = true,
    capitalizeFirst = true, // 👈 nueva opción
  } = options;

  const [value, setValue] = useState(initialValue);

  function capitalize(text) {
    if (!text) return "";
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function onChange(e) {
    let v = e.target.value;

    if (trimSpaces) v = v.replace(/\s+/g, " ");
    if (capitalizeFirst) v = capitalize(v);

    setValue(v);
  }

  return { value, setValue, onChange };
}

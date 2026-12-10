import { Search } from "lucide-react";
import { INDIAN_STATES, SCHEME_CATEGORIES } from "@shared/schemes/constants";
import type { SchemeFilter } from "@shared/schemes/types";
import "./SchemeFilters.css";

interface SchemeFiltersProps {
  search: string;
  category: string;
  state: string;
  onSearchChange: (value: string) => void;
  onFilterChange: (filter: Pick<SchemeFilter, "category" | "state">) => void;
}

export function SchemeFilters({ search, category, state, onSearchChange, onFilterChange }: SchemeFiltersProps) {
  return (
    <div className="scheme-filters">
      <div className="scheme-filters__search">
        <Search size={18} aria-hidden />
        <input
          className="input"
          type="search"
          value={search}
          placeholder="Search by name or description"
          aria-label="Search schemes"
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>
      <select
        className="select"
        value={category}
        aria-label="Category"
        onChange={(event) => onFilterChange({ category: event.target.value, state })}
      >
        <option value="">All categories</option>
        {SCHEME_CATEGORIES.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <select
        className="select"
        value={state}
        aria-label="State"
        onChange={(event) => onFilterChange({ category, state: event.target.value })}
      >
        <option value="">All states</option>
        {INDIAN_STATES.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    </div>
  );
}

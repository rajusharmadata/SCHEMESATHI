import { errorMessage } from "@shared/api/errors";
import { EmptyState } from "@shared/components/ui/EmptyState";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { Pagination } from "@shared/components/ui/Pagination";
import { Spinner } from "@shared/components/ui/Spinner";
import { useDebouncedValue } from "@shared/hooks/useDebouncedValue";
import { useSchemes } from "@shared/schemes/api";
import { useState } from "react";
import { useSavedSchemes } from "./api";
import { SchemeFilters } from "./components/SchemeFilters";
import { SchemeGrid } from "./components/SchemeGrid";

export function SchemesPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [state, setState] = useState("");
  const [page, setPage] = useState(0);

  const debouncedSearch = useDebouncedValue(search);
  const { schemes, loading, error } = useSchemes({ search: debouncedSearch.trim() || undefined, category: category || undefined, state: state || undefined }, page);
  const saved = useSavedSchemes();
  const savedIds = new Set(saved.data?.savedSchemes.map((scheme) => scheme.id));

  let content;
  if (!schemes && loading) {
    content = <Spinner size={28} />;
  } else if (!schemes) {
    content = <ErrorNotice message={errorMessage(error)} />;
  } else if (schemes.items.length === 0) {
    content = (
      <EmptyState title="No schemes match your search">
        <p>Try a different word, or choose All categories and All states.</p>
      </EmptyState>
    );
  } else {
    content = (
      <>
        <SchemeGrid schemes={schemes.items} savedIds={savedIds} />
        <Pagination page={page} hasNext={page + 1 < schemes.totalPages} totalPages={schemes.totalPages} onChange={setPage} />
      </>
    );
  }

  return (
    <div className="page">
      <div className="page__inner">
        <h1 className="page__title">Schemes</h1>
        <p className="page__intro">Browse the schemes we have documents for. Choose a state to see its schemes and the ones that apply to all of India.</p>
        <SchemeFilters
          search={search}
          category={category}
          state={state}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(0);
          }}
          onFilterChange={(next) => {
            setCategory(next.category ?? "");
            setState(next.state ?? "");
            setPage(0);
          }}
        />
        {content}
      </div>
    </div>
  );
}

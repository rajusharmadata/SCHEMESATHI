import { errorMessage } from "@shared/api/errors";
import { Button } from "@shared/components/ui/Button";
import { EmptyState } from "@shared/components/ui/EmptyState";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { Spinner } from "@shared/components/ui/Spinner";
import { Link } from "react-router-dom";
import { useSavedSchemes } from "./api";
import { SchemeGrid } from "./components/SchemeGrid";

export function SavedSchemesPage() {
  const { data, loading, error } = useSavedSchemes();
  const saved = data?.savedSchemes;

  let content;
  if (!saved && loading) {
    content = <Spinner size={28} />;
  } else if (!saved) {
    content = <ErrorNotice message={errorMessage(error)} />;
  } else if (saved.length === 0) {
    content = (
      <EmptyState title="You have not saved any schemes">
        <p>Tap the bookmark on a scheme to keep it here.</p>
        <Link to="/schemes">
          <Button variant="primary" tabIndex={-1}>
            Browse schemes
          </Button>
        </Link>
      </EmptyState>
    );
  } else {
    content = <SchemeGrid schemes={saved} savedIds={new Set(saved.map((scheme) => scheme.id))} />;
  }

  return (
    <div className="page">
      <div className="page__inner">
        <h1 className="page__title">Saved schemes</h1>
        <p className="page__intro">The schemes you bookmarked, newest first.</p>
        <div style={{ marginTop: 24 }}>{content}</div>
      </div>
    </div>
  );
}

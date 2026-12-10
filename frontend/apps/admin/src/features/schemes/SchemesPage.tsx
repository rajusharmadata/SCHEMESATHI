import { errorMessage } from "@shared/api/errors";
import { Button } from "@shared/components/ui/Button";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { IconButton } from "@shared/components/ui/IconButton";
import { Pagination } from "@shared/components/ui/Pagination";
import { Spinner } from "@shared/components/ui/Spinner";
import { useSchemes } from "@shared/schemes/api";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { DocumentsPanel } from "../documents/DocumentsPanel";
import { useDeleteScheme } from "./api";
import { CreateSchemeForm } from "./components/CreateSchemeForm";
import "./SchemesPage.css";

const PAGE_SIZE = 10;

export function SchemesPage() {
  const [page, setPage] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { schemes, loading, error } = useSchemes({}, page, PAGE_SIZE);
  const { remove } = useDeleteScheme();

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete "${name}" with all its documents? This cannot be undone.`)) return;
    setDeleteError(null);
    try {
      await remove(id);
    } catch (caught) {
      setDeleteError(errorMessage(caught));
    }
  }

  return (
    <div className="page">
      <div className="page__inner">
        <h1 className="page__title">Schemes and documents</h1>
        <p className="page__intro">Add a scheme, then upload its official PDF. The chat answers only from documents marked Ready.</p>

        <section className="schemes-admin">
          {showForm ? (
            <CreateSchemeForm onCreated={() => setShowForm(false)} />
          ) : (
            <Button variant="primary" icon={<Plus size={18} />} onClick={() => setShowForm(true)}>
              New scheme
            </Button>
          )}

          {deleteError && <ErrorNotice message={deleteError} />}
          {!schemes && loading && <Spinner size={28} />}
          {!schemes && error && <ErrorNotice message={errorMessage(error)} />}

          {schemes && (
            <>
              <ul className="schemes-admin__list">
                {schemes.items.map((scheme) => {
                  const open = openId === scheme.id;
                  return (
                    <li key={scheme.id} className="schemes-admin__item">
                      <div className="schemes-admin__row">
                        <button type="button" className="schemes-admin__toggle" aria-expanded={open} onClick={() => setOpenId(open ? null : scheme.id)}>
                          <ChevronDown size={18} className={open ? "schemes-admin__chevron schemes-admin__chevron--open" : "schemes-admin__chevron"} />
                          <span className="schemes-admin__name">{scheme.name}</span>
                          <span className="schemes-admin__meta">{scheme.state ?? "All India"}</span>
                        </button>
                        <IconButton label={`Delete ${scheme.name}`} onClick={() => void handleDelete(scheme.id, scheme.name)}>
                          <Trash2 size={17} />
                        </IconButton>
                      </div>
                      {open && <DocumentsPanel schemeId={scheme.id} />}
                    </li>
                  );
                })}
              </ul>
              {schemes.items.length === 0 && <p className="schemes-admin__empty">No schemes yet. Add the first one.</p>}
              <Pagination page={page} hasNext={page + 1 < schemes.totalPages} totalPages={schemes.totalPages} onChange={setPage} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

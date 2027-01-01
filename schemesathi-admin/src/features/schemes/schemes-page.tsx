"use client";

import { FolderOpen, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorNotice } from "@/components/common/error-notice";
import { Pagination } from "@/components/common/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { errorMessage } from "@/lib/api/errors";
import { DocumentsPanel } from "@/features/documents/documents-panel";
import { useDeleteScheme, useSchemes } from "./api";
import { CreateSchemeDialog } from "./components/create-scheme-dialog";
import { NONE, SCHEME_CATEGORIES } from "./constants";
import type { Scheme } from "./types";

const PAGE_SIZE = 10;

export function SchemesPage() {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [toDelete, setToDelete] = useState<Scheme | null>(null);

  const debouncedSearch = useDebouncedValue(search).trim();
  const filter = { search: debouncedSearch || undefined, category: category || undefined };
  const isFiltering = Boolean(filter.search || filter.category);

  const { schemes, loading, error } = useSchemes(filter, page, PAGE_SIZE);
  const { remove, isPending: deleting } = useDeleteScheme();

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await remove(toDelete.id);
      toast.success(`"${toDelete.name}" deleted`);
      if (schemes?.items.length === 1 && page > 0) setPage(page - 1); // the page we were on is now empty
      setToDelete(null);
    } catch (caught) {
      toast.error(errorMessage(caught));
    }
  }

  return (
    <>
      <PageHeader
        title="Schemes and documents"
        description="Add a scheme, then upload its official PDF. The chat answers only from documents marked Ready."
        action={<CreateSchemeDialog />}
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Search schemes"
            placeholder="Search schemes"
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <Select
          value={category || NONE}
          onValueChange={(value) => {
            setCategory(value === NONE ? "" : value);
            setPage(0);
          }}
        >
          <SelectTrigger aria-label="Filter by category" className="sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>All categories</SelectItem>
            {SCHEME_CATEGORIES.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!schemes && loading && <ListSkeleton />}
      {!schemes && error && <ErrorNotice message={errorMessage(error)} />}

      {schemes &&
        (schemes.items.length === 0 ? (
          <EmptyState icon={<FolderOpen />} title={isFiltering ? "No schemes match" : "No schemes yet"}>
            {isFiltering ? "Try a different word or clear the category." : "Add the first scheme, then upload its official PDF."}
          </EmptyState>
        ) : (
          <>
            <Accordion type="single" collapsible className="overflow-hidden rounded-xl border bg-card">
              {schemes.items.map((scheme) => (
                <AccordionItem key={scheme.id} value={scheme.id}>
                  <div className="flex items-center pr-2">
                    <AccordionTrigger>
                      <span className="min-w-0 flex-1 truncate">{scheme.name}</span>
                      <Badge variant="outline" className="hidden sm:inline-flex">
                        {scheme.state ?? "All India"}
                      </Badge>
                    </AccordionTrigger>
                    <Button variant="ghost" size="icon-sm" aria-label={`Delete ${scheme.name}`} className="text-muted-foreground hover:text-destructive" onClick={() => setToDelete(scheme)}>
                      <Trash2 />
                    </Button>
                  </div>
                  {/* Radix mounts this only while open, so the documents query runs only for the scheme you opened. */}
                  <AccordionContent>
                    <DocumentsPanel schemeId={scheme.id} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <Pagination page={page} hasNext={page + 1 < schemes.totalPages} totalPages={schemes.totalPages} onChange={setPage} />
          </>
        ))}

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && !deleting && setToDelete(null)}
        title="Delete this scheme?"
        description={
          <>
            <strong className="text-foreground">{toDelete?.name}</strong> and all its documents will be deleted. This cannot be undone.
          </>
        }
        confirmLabel="Delete scheme"
        pending={deleting}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border bg-card" aria-hidden>
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 border-b px-4 py-4 last:border-b-0">
          <Skeleton className="size-4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { DownloadIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import { PageHead, SelectBox, StatCard } from "@/components/admin/kit";
import { RecordViewDialog, onRowActivate, useRecordView } from "@/components/shared/record-view-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SearchClearButton } from "@/components/tables/search-clear-button";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCollection } from "@/hooks/use-collection";
import { formatDate } from "@/lib/frontend-services/calc";
import { COLLECTIONS } from "@/lib/frontend-services/collections";
import { downloadCsv } from "@/lib/frontend-services/csv";
import type { TrainingProgram, TrainingRegistration } from "@/types/commerce";

/**
 * Module 1.5 - Training Registrations (frontend only).
 * TR-01: view, search, filter by programme and export CSV. Registrations are
 * created by customers on the Training Portal; there is no create, edit,
 * delete or approval operation here (BRD 1.5.6).
 */

const ALL = "";

export function TrainingRegistrationsWorkspace() {
  const { items: registrations } = useCollection<TrainingRegistration>(COLLECTIONS.trainingRegistrations);
  const { items: programmes } = useCollection<TrainingProgram>(COLLECTIONS.trainingPrograms);
  const [search, setSearch] = useState("");
  const [programme, setProgramme] = useState(ALL);

  const record = useRecordView(registrations);
  const programmeName = (id: string) => programmes.find((p) => p.id === id)?.title ?? id;

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return [...registrations]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((r) => programme === ALL || r.programId === programme)
      .filter(
        (r) =>
          needle === "" ||
          `${r.name} ${r.email} ${r.phone} ${programmeName(r.programId)} ${r.programId}`.toLowerCase().includes(needle),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registrations, programmes, search, programme]);

  const now = new Date();
  const thisMonth = registrations.filter((r) => {
    const d = new Date(r.createdAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;
  const programmeCount = new Set(registrations.map((r) => r.programId)).size;
  function exportCsv() {
    if (rows.length === 0) {
      toast.error("No data found to export.");
      return;
    }
    downloadCsv(
      "training-registrations",
      rows.map((r) => ({
        Name: r.name,
        Email: r.email,
        Phone: r.phone,
        Programme: programmeName(r.programId),
        "Registered On": formatDate(r.createdAt),
      })),
    );
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Workshop Registrations"
        description="Registrations submitted through the Demos & Workshops page."
        actions={
          <Button variant="outline" onClick={exportCsv}>
            <DownloadIcon /> Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total Registrations" value={registrations.length} />
        <StatCard label="Workshops" value={programmeCount} />
        <StatCard label="This Month" value={thisMonth} />
        <StatCard label="Showing" value={rows.length} />
      </div>

      <Card className="overflow-hidden">
        <div className="border-border/70 flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Input
              type="search"
              placeholder="Search by name, email, phone or workshop"
              aria-label="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pr-9 [&::-webkit-search-cancel-button]:hidden"
            />
            <SearchClearButton values={[search]} onClear={() => setSearch("")} />
          </div>
          <div className="sm:w-64">
            <SelectBox
              aria-label="Workshop"
              value={programme}
              onChange={setProgramme}
              allowEmpty
              emptyLabel="All Workshops"
              options={programmes.map((p) => ({ value: p.id, label: p.title }))}
            />
          </div>
          {programme !== ALL ? (
            <Button variant="ghost" onClick={() => setProgramme(ALL)}>
              <XIcon /> Clear filters
            </Button>
          ) : null}
        </div>
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12">#</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Workshop</TableHead>
                <TableHead>Registered On</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground py-8 text-center text-sm">
                    No data found
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r, i) => (
                  <TableRow key={r.id} className="cursor-pointer" onClick={(e) => onRowActivate(e, () => record.view(r))}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.email}</TableCell>
                    <TableCell>{r.phone}</TableCell>
                    <TableCell>{programmeName(r.programId)}</TableCell>
                    <TableCell>{formatDate(r.createdAt)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <RecordViewDialog
        open={record.record !== null}
        onClose={record.close}
        title="Registration details"
        description={record.record?.id}
        items={
          record.record
            ? [
                { label: "Name", value: record.record.name },
                { label: "Email", value: record.record.email },
                { label: "Phone", value: record.record.phone },
                { label: "Workshop", value: programmeName(record.record.programId) },
                { label: "Registered On", value: formatDate(record.record.createdAt) },
              ]
            : []
        }
      />
    </div>
  );
}

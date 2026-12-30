"use client";

import { ArrowLeft, ArrowRight, FileText, Inbox, Pencil, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/button";
import { DetailList } from "@/components/detail-list";
import { FormDialog } from "@/components/dialog";
import { Panel } from "@/components/panel";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { FollowUp, StatusBadge } from "@/components/enquiry-parts";
import { TextField } from "@/components/form";
import { QuoteTable } from "@/components/quote-parts";
import { ActionsCell, Cell, DataView, PageHeader, Table } from "@/components/list";
import { api } from "@/lib/api";
import { textOrNull } from "@/lib/form-data";
import { formatDateTime, tripSummary } from "@/lib/format";
import type { CustomerWithEnquiries, Page, QuoteRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function CustomerPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const customer = useApi<CustomerWithEnquiries>(`/customers/${id}`);
  const quotes = useApi<Page<QuoteRow>>(`/quotes?customerId=${id}&limit=100`);
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  async function save(data: FormData) {
    await api(`/customers/${id}`, {
      method: "PATCH",
      body: { name: data.get("name"), phone: data.get("phone"), email: textOrNull(data, "email") },
    });
    setIsEditing(false);
    customer.reload();
  }

  return (
    <>
      <Link href="/customers" className="mb-5 inline-flex items-center gap-2 text-sm hover:underline">
        <ArrowLeft aria-hidden className="size-4" /> All customers
      </Link>
      <DataView state={customer}>
        {(data) => (
          <>
            <PageHeader title={data.name}>
              <Button onClick={() => setIsEditing(true)}>
                <Pencil aria-hidden className="size-4" /> Change details
              </Button>
              <Button variant="primary" onClick={() => setIsAdding(true)}>
                <Plus aria-hidden className="size-4" /> New trip
              </Button>
            </PageHeader>
            <Panel title="Details" icon={UserRound} flush>
              <DetailList
                items={[
                  [
                    "Phone",
                    <a
                      key="phone"
                      href={`tel:${data.phone}`}
                      className="underline decoration-line decoration-2 underline-offset-4 hover:decoration-ink"
                    >
                      {data.phone}
                    </a>,
                  ],
                  ["Email", data.email],
                  ["Added", formatDateTime(data.createdAt)],
                ]}
              />
            </Panel>

            <Panel title="Enquiries" icon={Inbox} flush className="mt-5">
              {data.enquiries.length === 0 ? (
                <p className="p-5 text-muted">No enquiries yet.</p>
              ) : (
                <Table head={["Trip", "Status", "Next call", "Looked after by", "Note", ""]}>
                  {data.enquiries.map((row) => (
                    <tr key={row.id}>
                      <Cell className="min-w-48">
                        <span className="font-medium">{row.destination ?? "Trip not decided"}</span>
                        <span className="block text-muted">{tripSummary(row)}</span>
                      </Cell>
                      <Cell>
                        <StatusBadge status={row.status} />
                      </Cell>
                      <Cell className="whitespace-nowrap">
                        <FollowUp enquiry={row} />
                      </Cell>
                      <Cell>{row.assignedToName ?? <span className="text-muted">Nobody yet</span>}</Cell>
                      <Cell className="max-w-xs whitespace-pre-line text-muted">{row.note}</Cell>
                      <ActionsCell>
                        <ButtonLink href={`/enquiries/${row.id}`} variant="quiet" className="min-h-10! px-4!">
                          Open <ArrowRight aria-hidden className="size-4" />
                        </ButtonLink>
                      </ActionsCell>
                    </tr>
                  ))}
                </Table>
              )}
            </Panel>

            <Panel title="Quotes" icon={FileText} flush className="mt-5">
              <DataView state={quotes} isEmpty={(page) => page.total === 0} empty="No quotes yet. Open an enquiry above to make one.">
                {(page) => <QuoteTable rows={page.items} showCustomer={false} />}
              </DataView>
            </Panel>

            {isEditing && (
              <FormDialog title="Change details" submitLabel="Save" onSubmit={save} onClose={() => setIsEditing(false)}>
                <TextField label="Name" name="name" defaultValue={data.name} required />
                <TextField label="Phone" name="phone" type="tel" defaultValue={data.phone} required />
                <TextField label="Email" name="email" type="email" defaultValue={data.email ?? ""} />
              </FormDialog>
            )}
            {isAdding && (
              <EnquiryDialog
                title={`New trip for ${data.name}`}
                customer={data}
                onClose={() => setIsAdding(false)}
                onSaved={(enquiry) => router.push(`/enquiries/${enquiry.id}`)}
              />
            )}
          </>
        )}
      </DataView>
    </>
  );
}

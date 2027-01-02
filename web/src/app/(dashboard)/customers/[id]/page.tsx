"use client";

import { FileText, Inbox, Pencil, Plus, TicketCheck } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { BackLink } from "@/components/back-link";
import { Button } from "@/components/button";
import { FormDialog } from "@/components/dialog";
import { Panel } from "@/components/panel";
import { PersonHeader } from "@/components/person-header";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { FollowUp, StatusBadge } from "@/components/enquiry-parts";
import { TextField } from "@/components/form";
import { QuoteTable } from "@/components/quote-parts";
import { Cell, DataView, OpenCell, Row, Table } from "@/components/list";
import { api } from "@/lib/api";
import { textOrNull } from "@/lib/form-data";
import { formatDate, formatRupees, plural, quoteNumber, tripSummary } from "@/lib/format";
import type { CustomerWithEnquiries, Page, QuoteRow } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function CustomerPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const customer = useApi<CustomerWithEnquiries>(`/customers/${id}`);
  const quotes = useApi<Page<QuoteRow>>(`/quotes?customerId=${id}&limit=100`);
  const booked = quotes.data?.items.filter((quote) => quote.status === "accepted" && quote.bookingId) ?? [];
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
      <BackLink href="/customers">All customers</BackLink>
      <DataView state={customer}>
        {(data) => (
          <>
            <PersonHeader
              name={data.name}
              phone={data.phone}
              note={`${data.email ? `${data.email}. ` : ""}Customer since ${formatDate(data.createdAt.slice(0, 10))}`}
            >
              <Button onClick={() => setIsEditing(true)}>
                <Pencil aria-hidden className="size-4" /> Change details
              </Button>
              <Button variant="primary" onClick={() => setIsAdding(true)}>
                <Plus aria-hidden className="size-4" /> New trip
              </Button>
            </PersonHeader>

            {booked.length > 0 && (
              <Panel title="Bookings" icon={TicketCheck} flush className="mb-5">
                <Table head={["Trip", "Price", "Quote", ""]}>
                  {booked.map((row) => (
                    <Row key={row.id} href={`/bookings/${row.bookingId}`}>
                      <Cell>
                        <Link href={`/bookings/${row.bookingId}`} className="font-medium underline-offset-4 group-hover:underline">
                          {row.title}
                        </Link>
                        <span className="block text-[0.8125rem] text-muted">
                          {formatDate(row.startDate)}, {plural(row.nights, "night")}
                        </span>
                      </Cell>
                      <Cell onPhone="corner" className="font-medium tabular-nums">
                        {row.acceptedOption !== null && formatRupees(row.options[row.acceptedOption].total)}
                      </Cell>
                      <Cell onPhone="hide">{quoteNumber(row)}</Cell>
                      <OpenCell href={`/bookings/${row.bookingId}`} name={row.title} />
                    </Row>
                  ))}
                </Table>
              </Panel>
            )}

            <Panel title="Quotes" icon={FileText} flush className="mb-5">
              <DataView state={quotes} isEmpty={(page) => page.total === 0} empty="No quotes yet. Open an enquiry to make one.">
                {(page) => <QuoteTable rows={page.items} showCustomer={false} />}
              </DataView>
            </Panel>

            <Panel title="Enquiries" icon={Inbox} flush>
              {data.enquiries.length === 0 ? (
                <p className="p-5 text-muted">No enquiries yet.</p>
              ) : (
                <Table head={["Trip", "Status", "Next call", "Looked after by", ""]}>
                  {data.enquiries.map((row) => (
                    <Row key={row.id} href={`/enquiries/${row.id}`}>
                      <Cell className="@4xl/table:min-w-48">
                        <Link href={`/enquiries/${row.id}`} className="font-medium underline-offset-4 group-hover:underline">
                          {row.destination ?? "Trip not decided"}
                        </Link>
                        <span className="block text-[0.8125rem] text-muted">{tripSummary(row)}</span>
                      </Cell>
                      <Cell onPhone="corner">
                        <StatusBadge status={row.status} />
                      </Cell>
                      <Cell label="Next call:" className="whitespace-nowrap">
                        <FollowUp enquiry={row} />
                      </Cell>
                      <Cell onPhone="hide">{row.assignedToName ?? <span className="text-muted">Nobody yet</span>}</Cell>
                      <OpenCell href={`/enquiries/${row.id}`} name={row.destination ?? "enquiry"} />
                    </Row>
                  ))}
                </Table>
              )}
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

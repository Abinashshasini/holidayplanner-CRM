"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/button";
import { DetailList } from "@/components/detail-list";
import { FormDialog } from "@/components/dialog";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { FollowUp, StatusBadge } from "@/components/enquiry-parts";
import { TextField } from "@/components/form";
import { ActionsCell, Cell, DataView, PageHeader, Table } from "@/components/list";
import { api } from "@/lib/api";
import { textOrNull } from "@/lib/form-data";
import { formatDateTime, tripSummary } from "@/lib/format";
import type { CustomerWithEnquiries, EnquiryDetails } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function CustomerPage() {
  const { id } = useParams<{ id: string }>();
  const customer = useApi<CustomerWithEnquiries>(`/customers/${id}`);
  const [isEditing, setIsEditing] = useState(false);
  const [enquiry, setEnquiry] = useState<EnquiryDetails | "new" | null>(null);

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
      <Link href="/customers" className="mb-3 inline-block text-sm text-lagoon hover:underline">
        Back to customers
      </Link>
      <DataView state={customer}>
        {(data) => (
          <>
            <PageHeader title={data.name}>
              <Button onClick={() => setIsEditing(true)}>Edit customer</Button>
              <Button variant="primary" onClick={() => setEnquiry("new")}>
                Add enquiry
              </Button>
            </PageHeader>
            <DetailList
              items={[
                ["Phone", <a key="phone" href={`tel:${data.phone}`} className="text-lagoon hover:underline">{data.phone}</a>],
                ["Email", data.email],
                ["Added", formatDateTime(data.createdAt)],
              ]}
            />

            <h2 className="mb-3 text-lg font-bold">Enquiries</h2>
            {data.enquiries.length === 0 ? (
              <p className="text-sm text-muted">No enquiries yet.</p>
            ) : (
              <Table head={["Trip", "Status", "Next follow-up", "Assigned to", "Note", ""]}>
                {data.enquiries.map((row) => (
                  <tr key={row.id}>
                    <Cell className="min-w-48">
                      <span className="font-medium">{row.destination ?? "Destination not set"}</span>
                      <span className="block text-muted">{tripSummary(row)}</span>
                    </Cell>
                    <Cell>
                      <StatusBadge status={row.status} />
                    </Cell>
                    <Cell className="whitespace-nowrap">
                      <FollowUp enquiry={row} />
                    </Cell>
                    <Cell>{row.assignedToName ?? <span className="text-muted">Nobody</span>}</Cell>
                    <Cell className="max-w-xs whitespace-pre-line text-muted">{row.note}</Cell>
                    <ActionsCell>
                      <Button variant="quiet" onClick={() => setEnquiry(row)}>Edit</Button>
                    </ActionsCell>
                  </tr>
                ))}
              </Table>
            )}

            {isEditing && (
              <FormDialog title="Edit customer" submitLabel="Save customer" onSubmit={save} onClose={() => setIsEditing(false)}>
                <TextField label="Name" name="name" defaultValue={data.name} required />
                <TextField label="Phone" name="phone" type="tel" defaultValue={data.phone} required />
                <TextField label="Email" name="email" type="email" defaultValue={data.email ?? ""} />
              </FormDialog>
            )}
            {enquiry && (
              <EnquiryDialog
                title={enquiry === "new" ? `Add enquiry for ${data.name}` : `Enquiry from ${data.name}`}
                enquiry={enquiry === "new" ? undefined : enquiry}
                customer={data}
                onClose={() => setEnquiry(null)}
                onSaved={() => {
                  setEnquiry(null);
                  customer.reload();
                }}
              />
            )}
          </>
        )}
      </DataView>
    </>
  );
}

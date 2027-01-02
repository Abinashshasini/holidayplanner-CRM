import { ButtonLink } from "@/components/button";
import { EmptyState } from "@/components/list";

// Every address that is not a page ends here. The menu stays, so nobody is lost.
export default function MissingPage() {
  return (
    <EmptyState>
      <h1 className="text-lg text-ink">We cannot find this page</h1>
      <p className="mt-1 mb-5">The address may be wrong or old.</p>
      <ButtonLink href="/home" variant="primary">
        Go to Home
      </ButtonLink>
    </EmptyState>
  );
}

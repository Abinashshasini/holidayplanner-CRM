import Link from "next/link";

const styles = {
  primary: "bg-primary text-white hover:bg-primary-dark",
  secondary: "border border-field/60 bg-white text-ink hover:border-ink",
  danger: "bg-danger text-white hover:brightness-90",
  quiet: "text-primary-dark hover:bg-primary-soft",
};

type Variant = keyof typeof styles;

const buttonStyle = (variant: Variant, className: string) =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-box px-5 py-2 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-45 ${styles[variant]} ${className}`;

type ButtonProps = React.ComponentProps<"button"> & { variant?: Variant };

export const Button = ({ variant = "secondary", className = "", type = "button", ...props }: ButtonProps) => (
  <button type={type} className={buttonStyle(variant, className)} {...props} />
);

type ButtonLinkProps = React.ComponentProps<typeof Link> & { variant?: Variant; className?: string };

// Looks like a button, but opens a page. So a middle click and "open in new tab" work.
export const ButtonLink = ({ variant = "secondary", className = "", ...props }: ButtonLinkProps) => (
  <Link className={buttonStyle(variant, className)} {...props} />
);

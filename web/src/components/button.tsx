const styles = {
  primary: "bg-lagoon text-white hover:bg-lagoon-dark",
  secondary: "border border-line bg-white text-ink hover:border-lagoon hover:text-lagoon",
  danger: "bg-danger text-white hover:brightness-90",
  quiet: "text-lagoon hover:underline underline-offset-4 px-1!",
};

type Props = React.ComponentProps<"button"> & { variant?: keyof typeof styles };

export function Button({ variant = "secondary", className = "", type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-9 items-center justify-center rounded-md px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}

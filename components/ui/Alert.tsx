import type { ReactNode } from "react";

type AlertVariant = "error" | "info";

interface AlertProps {
  title: string;
  children: ReactNode;
  variant?: AlertVariant;
}

const variantToClassName: Record<AlertVariant, string> = {
  error: "alert alert-error",
  info: "alert alert-info",
};

export function Alert({ title, children, variant = "info" }: AlertProps) {
  const isError = variant === "error";

  return (
    <section
      className={variantToClassName[variant]}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
    >
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-1 text-sm">{children}</div>
    </section>
  );
}

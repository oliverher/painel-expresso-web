import { Fragment, type ReactNode } from "react";

/**
 * Renders "EXPRESSO" with the "SS" italic + orange.
 */
export function Expresso({ className }: { className?: string }) {
  return (
    <span className={className}>
      E<span>XPRE</span>
      <i className="not-italic">
        <span className="italic text-warning">SS</span>
      </i>
      O
    </span>
  );
}

/**
 * Replace every occurrence of "EXPRESSO" inside a string with the styled <Expresso /> brand.
 * Returns the original input unchanged if it does not contain "EXPRESSO".
 */
export function withExpresso(input: ReactNode): ReactNode {
  if (typeof input !== "string") return input;
  if (!input.includes("EXPRESSO")) return input;
  const parts = input.split("EXPRESSO");
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {p}
          {i < parts.length - 1 && <Expresso />}
        </Fragment>
      ))}
    </>
  );
}

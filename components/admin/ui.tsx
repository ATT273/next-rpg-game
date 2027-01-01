import { buttonClass } from "@/constants/css.constants";
import { cn } from "@/lib/utils";

export const FIELD_CLASS = "rounded border border-stone-500 bg-white px-2 py-1 text-base text-stone-900";

export const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="flex flex-col gap-2 border-b border-stone-400 pb-3 last:border-b-0">
    <h3 className="text-lg font-bold">{title}</h3>
    {children}
  </section>
);

export const NumberField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) => (
  <label className="flex items-center justify-between gap-2">
    <span className="uppercase">{label}</span>
    <input
      type="number"
      className={cn(FIELD_CLASS, "w-24")}
      value={value}
      onChange={(e) => onChange(Number(e.target.value) || 0)}
    />
  </label>
);

export const Btn = ({
  active,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) => (
  <button type="button" className={buttonClass(active ? "crimson" : "iron", "sm", className)} {...props} />
);

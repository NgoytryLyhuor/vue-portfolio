import { customerSchema, type CustomerInput } from "@shared/orderInput";
import { US_STATES } from "@shared/pricing";

export type CustomerDraft = {
  name: string;
  email: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  zip: string;
  note: string;
};

export const EMPTY_CUSTOMER: CustomerDraft = {
  name: "",
  email: "",
  phone: "",
  address1: "",
  address2: "",
  city: "",
  state: "",
  zip: "",
  note: "",
};

export type FieldErrors = Partial<Record<keyof CustomerDraft, string>>;

/** Validate with the same rules the server uses. */
export function checkCustomer(d: CustomerDraft): { ok: true; value: CustomerInput } | { ok: false; errors: FieldErrors } {
  const r = customerSchema.safeParse({
    ...d,
    phone: d.phone.trim() || null,
    address2: d.address2.trim() || null,
    note: d.note.trim() || null,
  });
  if (r.success) return { ok: true, value: r.data };
  const errors: FieldErrors = {};
  for (const issue of r.error.issues) {
    const k = issue.path[0] as keyof CustomerDraft;
    if (k && !errors[k]) errors[k] = issue.message;
  }
  return { ok: false, errors };
}

export function focusFirstError(errors: FieldErrors, prefix: string) {
  const order: (keyof CustomerDraft)[] = ["name", "email", "phone", "address1", "address2", "city", "state", "zip", "note"];
  const k = order.find(f => errors[f]);
  if (k) document.getElementById(`${prefix}-${k}`)?.focus();
}

type Props = {
  value: CustomerDraft;
  onChange: (d: CustomerDraft) => void;
  errors: FieldErrors;
  prefix?: string;
  withNote?: boolean;
};

export function CustomerFields({ value, onChange, errors, prefix = "c", withNote = true }: Props) {
  const field = (k: keyof CustomerDraft, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label" htmlFor={`${prefix}-${k}`}>
        {label}
      </label>
      <input
        id={`${prefix}-${k}`}
        className="field"
        value={value[k]}
        aria-invalid={errors[k] ? true : undefined}
        aria-describedby={errors[k] ? `${prefix}-${k}-err` : undefined}
        onChange={e => onChange({ ...value, [k]: e.target.value })}
        {...extra}
      />
      {errors[k] && (
        <p id={`${prefix}-${k}-err`} className="mt-2 text-base text-[#a5483a]">
          {errors[k]}
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      {field("name", "Name", { autoComplete: "name" })}
      <div className="grid gap-5 md:grid-cols-2">
        {field("email", "Email", { type: "email", autoComplete: "email", inputMode: "email" })}
        {field("phone", "Phone (optional)", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "(555) 010-0000" })}
      </div>
      {field("address1", "Shipping address", { autoComplete: "address-line1", placeholder: "Street and number" })}
      {field("address2", "Apt, suite (optional)", { autoComplete: "address-line2" })}
      <div className="grid grid-cols-2 gap-5 md:grid-cols-[2fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">{field("city", "City", { autoComplete: "address-level2" })}</div>
        <div>
          <label className="label" htmlFor={`${prefix}-state`}>
            State
          </label>
          <select
            id={`${prefix}-state`}
            className="field appearance-none"
            value={value.state}
            aria-invalid={errors.state ? true : undefined}
            autoComplete="address-level1"
            onChange={e => onChange({ ...value, state: e.target.value })}
          >
            <option value="">—</option>
            {US_STATES.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {errors.state && <p className="mt-2 text-base text-[#a5483a]">{errors.state}</p>}
        </div>
        {field("zip", "ZIP", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 10 })}
      </div>
      {withNote && (
        <div>
          <label className="label" htmlFor={`${prefix}-note`}>
            Note for Wren (optional)
          </label>
          <textarea
            id={`${prefix}-note`}
            className="field min-h-[112px] resize-y"
            value={value.note}
            maxLength={1000}
            placeholder="A gift, a wall you are measuring for, a date you need it by"
            onChange={e => onChange({ ...value, note: e.target.value })}
          />
        </div>
      )}
    </div>
  );
}

import { trpc } from "@/lib/trpc";
import { brand } from "@shared/brand.config";
import { choiceLine, formatDay, formatUSD, priceCents, type PrintChoice } from "@shared/pricing";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { CustomerFields, EMPTY_CUSTOMER, checkCustomer, focusFirstError, type CustomerDraft, type FieldErrors } from "./CustomerFields";
import { HoldButton } from "./HoldButton";
import { PriceLine, PrintOptions } from "./PrintOptions";
import { editionLine, type Avail } from "./PrintSheet";

export type Selection = { printId: string; choice: PrintChoice };

type Props = {
  selection: Selection;
  onSelection: (s: Selection) => void;
  avails?: Avail[];
  onCharge?: (c: number) => void;
  onSent: (token: string) => void;
};

export function OrderForm({ selection, onSelection, avails, onCharge, onSent }: Props) {
  const [customer, setCustomer] = useState<CustomerDraft>(EMPTY_CUSTOMER);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sent, setSent] = useState(false);
  const create = trpc.orders.create.useMutation();
  const print = brand.prints.find(p => p.id === selection.printId) ?? brand.prints[0];
  const avail = avails?.find(a => a.id === print.id);
  const ok = avail ? avail.available : true;

  const canStart = useCallback(() => {
    if (!ok) return false;
    const r = checkCustomer(customer);
    if (!r.ok) {
      setErrors(r.errors);
      focusFirstError(r.errors, "o");
      return false;
    }
    setErrors({});
    return true;
  }, [customer, ok]);

  async function send() {
    const r = checkCustomer(customer);
    if (!r.ok) return;
    try {
      const res = await create.mutateAsync({ printId: print.id, choice: selection.choice, customer: r.value });
      if (!res) throw new Error("No response");
      setSent(true);
      onSent(res.token);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      toast.error(msg.includes("fetch") ? "We could not reach the studio. Try again in a moment." : msg);
    }
  }

  return (
    <form
      className="relative space-y-10"
      onSubmit={e => e.preventDefault()}
      noValidate
      aria-describedby="order-pay"
    >
      <fieldset>
        <legend className="label" id="o-print">
          Print
        </legend>
        <div role="radiogroup" aria-labelledby="o-print" className="grid grid-cols-5 gap-2">
          {brand.prints.map(p => {
            const a = avails?.find(x => x.id === p.id);
            const on = p.id === print.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={p.title}
                className="relative aspect-[3/2] overflow-hidden rounded-[10px] transition-[box-shadow,opacity] duration-200"
                style={{
                  boxShadow: on ? "0 0 0 2px var(--c-slate), 0 0 0 5px color-mix(in oklab, var(--c-alpenglow) 70%, transparent)" : "0 0 0 1px rgb(47 59 69 / 0.18)",
                  opacity: a && !a.available ? 0.4 : 1,
                }}
                onClick={() => onSelection({ ...selection, printId: p.id })}
              >
                <img src={p.image.thumb} alt="" className="h-full w-full object-cover" draggable={false} />
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          <p className="display text-[30px] text-slate md:text-[34px]">{print.title}</p>
          <p className="nums mt-1 text-slate/75">{editionLine(print, avail)}</p>
        </div>
      </fieldset>

      <PrintOptions value={selection.choice} onChange={choice => onSelection({ ...selection, choice })} idPrefix="o-opt" />

      <CustomerFields value={customer} onChange={setCustomer} errors={errors} prefix="o" />

      <div className="space-y-5 border-t border-slate/15 pt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <PriceLine choice={selection.choice} />
        </div>
        <p className="text-slate/80">{choiceLine(selection.choice)}</p>
        <p id="order-pay" className="text-slate/80">
          {brand.payment.detail}
        </p>
        <HoldButton
          label={ok ? brand.order.holdLabel : editionLine(print, avail)}
          canStart={canStart}
          onCharge={onCharge}
          onComplete={send}
          busy={create.isPending}
          done={sent}
        />
      </div>

      {sent && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-live="polite">
          <div
            className="stamp rounded-[14px] border-[3px] px-7 py-4 text-center"
            style={{ borderColor: "var(--c-pine)", color: "var(--c-pine)", background: "color-mix(in oklab, var(--c-snow) 88%, transparent)" }}
          >
            <p className="display text-[52px] uppercase tracking-[0.14em]">{brand.order.stamp}</p>
            <p className="nums text-lg font-medium">
              {formatDay(new Date())} · {formatUSD(priceCents(selection.choice))}
            </p>
          </div>
        </div>
      )}
    </form>
  );
}

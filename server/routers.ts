import { COOKIE_NAME } from "@shared/const";
import { ORDER_STATUSES } from "@shared/brand.config";
import { choiceLine, formatUSD, printById } from "@shared/pricing";
import { choiceSchema, createOrderSchema, customerSchema, tokenSchema } from "@shared/orderInput";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { Order } from "../drizzle/schema";
import { getSessionCookieOptions } from "./_core/cookies";
import { notifyOwner } from "./_core/notification";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import * as shop from "./shop";

function toTrpc(e: unknown): never {
  if (e instanceof shop.ShopError) {
    const code = e.code === "not_found" ? "NOT_FOUND" : e.code === "no_db" ? "INTERNAL_SERVER_ERROR" : "PRECONDITION_FAILED";
    throw new TRPCError({ code, message: e.message });
  }
  throw e;
}

async function tell(title: string, content: string) {
  try {
    await notifyOwner({ title, content });
  } catch (e) {
    console.warn("[notify] failed:", e);
  }
}

/** What the customer sees on their private status page. */
function publicOrder(o: Order) {
  const { id: _id, updatedAt: _u, ...rest } = o;
  return rest;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  shop: router({
    prints: publicProcedure.query(async () => {
      try {
        return await shop.availability();
      } catch (e) {
        toTrpc(e);
      }
    }),
  }),

  orders: router({
    create: publicProcedure.input(createOrderSchema).mutation(async ({ input }) => {
      try {
        const o = await shop.createOrder(input.printId, input.choice, input.customer);
        await tell(`New print request: ${o.printTitle} — ${o.name}`, shop.orderSummary(o));
        return { token: o.token };
      } catch (e) {
        toTrpc(e);
      }
    }),
    byToken: publicProcedure.input(tokenSchema).query(async ({ input }) => {
      try {
        const o = await shop.byToken(input.token);
        if (!o) throw new shop.ShopError("not_found", "We could not find that request.");
        return publicOrder(o);
      } catch (e) {
        toTrpc(e);
      }
    }),
    updateByToken: publicProcedure
      .input(tokenSchema.extend({ choice: choiceSchema.optional(), customer: customerSchema.optional() }))
      .mutation(async ({ input }) => {
        try {
          const { before, after } = await shop.updateByToken(input.token, { choice: input.choice, customer: input.customer });
          const changes: string[] = [];
          if (input.choice) changes.push(`Print: ${choiceLine(before)} → ${choiceLine(after)} (${formatUSD(after.priceCents)})`);
          if (input.customer) changes.push("Contact or shipping details updated.");
          await tell(`Request changed: ${after.printTitle} — ${after.name}`, `${changes.join("\n")}\n\n${shop.orderSummary(after)}`);
          return publicOrder(after);
        } catch (e) {
          toTrpc(e);
        }
      }),
    cancelByToken: publicProcedure.input(tokenSchema).mutation(async ({ input }) => {
      try {
        const o = await shop.cancelByToken(input.token);
        await tell(`Request cancelled: ${o.printTitle} — ${o.name}`, shop.orderSummary(o));
        return publicOrder(o);
      } catch (e) {
        toTrpc(e);
      }
    }),
  }),

  admin: router({
    orders: router({
      list: adminProcedure.query(async () => {
        try {
          return await shop.listOrders();
        } catch (e) {
          toTrpc(e);
        }
      }),
      update: adminProcedure
        .input(
          z.object({
            id: z.number().int().positive(),
            status: z.enum(ORDER_STATUSES).optional(),
            trackingCarrier: z.string().trim().max(24).nullable().optional(),
            trackingNumber: z.string().trim().max(64).nullable().optional(),
          }),
        )
        .mutation(async ({ input }) => {
          try {
            const { id, ...patch } = input;
            return await shop.adminUpdate(id, patch);
          } catch (e) {
            toTrpc(e);
          }
        }),
    }),
    prints: router({
      list: adminProcedure.query(async () => {
        try {
          const [avail, all] = await Promise.all([shop.availability(), shop.listOrders()]);
          return avail.map(a => {
            const mine = all.filter(o => o.printId === a.id);
            const open = mine.filter(o => o.status === "received" || o.status === "printing").length;
            const revenue = mine.filter(o => o.status !== "cancelled").reduce((s, o) => s + o.priceCents, 0);
            return { ...a, title: printById(a.id)?.title ?? a.id, open, total: mine.length, revenueCents: revenue };
          });
        } catch (e) {
          toTrpc(e);
        }
      }),
      setAvailable: adminProcedure
        .input(z.object({ printId: z.string().min(1).max(64), available: z.boolean() }))
        .mutation(async ({ input }) => {
          try {
            await shop.setAvailable(input.printId, input.available);
            return { ok: true };
          } catch (e) {
            toTrpc(e);
          }
        }),
    }),
  }),
});

export type AppRouter = typeof appRouter;

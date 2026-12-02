import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Stand-in for the Apify call: each token answers with whatever `behaviour` says.
const behaviour = new Map<string, () => unknown[]>();
const runActor = vi.fn(async (_actor: string, token: string) => (behaviour.get(token) ?? (() => [{ token }]))());

vi.mock("@/lib/apify", async (orig) => ({
  ...(await orig<typeof import("@/lib/apify")>()),
  runActor,
}));

const { ApifyTokenError } = await import("@/lib/apify");
const { apifyTokens, resetTokenRest, runActorWithFailover, TOKEN_REST_MS } = await import("@/lib/apify-tokens");

const outOfCredit = () => {
  throw new ApifyTokenError("The Apify account is out of credit.", 402);
};
const tried = () => runActor.mock.calls.map((c) => c[1]);

describe("Apify token rotation", () => {
  beforeEach(() => {
    process.env.APIFY_TOKENS = "t1, t2,t3\nt4";
    delete process.env.APIFY_TOKEN;
    behaviour.clear();
    runActor.mockClear();
    resetTokenRest();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("reads APIFY_TOKENS and APIFY_TOKEN, in order, without duplicates", () => {
    process.env.APIFY_TOKEN = "t2";
    expect(apifyTokens()).toEqual(["t1", "t2", "t3", "t4"]);
    process.env.APIFY_TOKENS = "";
    process.env.APIFY_TOKEN = "solo";
    expect(apifyTokens()).toEqual(["solo"]);
  });

  it("uses the first token when it works", async () => {
    expect(await runActorWithFailover("actor", {})).toEqual([{ token: "t1" }]);
    expect(tried()).toEqual(["t1"]);
  });

  it("moves to the next token when one is out of credit or rejected", async () => {
    behaviour.set("t1", outOfCredit);
    behaviour.set("t2", () => {
      throw new ApifyTokenError("Apify rejected the token.", 401);
    });
    expect(await runActorWithFailover("actor", {})).toEqual([{ token: "t3" }]);
    expect(tried()).toEqual(["t1", "t2", "t3"]);
  });

  it("skips a failed token on later runs until its rest is over", async () => {
    let now = 1_000_000;
    behaviour.set("t1", outOfCredit);
    await runActorWithFailover("actor", {}, () => now);
    runActor.mockClear();

    await runActorWithFailover("actor", {}, () => now);
    expect(tried()).toEqual(["t2"]);

    // Topped up and rested: it's first in line again.
    behaviour.delete("t1");
    now += TOKEN_REST_MS + 1;
    runActor.mockClear();
    expect(await runActorWithFailover("actor", {}, () => now)).toEqual([{ token: "t1" }]);
  });

  it("still tries resting tokens as a last resort", async () => {
    behaviour.set("t1", outOfCredit);
    for (const t of ["t2", "t3", "t4"]) behaviour.set(t, outOfCredit);
    await expect(runActorWithFailover("actor", {})).rejects.toThrow("out of credit");

    // t1 is topped up while everyone is resting.
    behaviour.delete("t1");
    runActor.mockClear();
    expect(await runActorWithFailover("actor", {})).toEqual([{ token: "t1" }]);
  });

  it("doesn't switch tokens for errors that aren't about the account", async () => {
    behaviour.set("t1", () => {
      throw new Error("Apify run of actor failed (500).");
    });
    await expect(runActorWithFailover("actor", {})).rejects.toThrow("(500)");
    expect(tried()).toEqual(["t1"]);
  });

  it("fails clearly with no tokens", async () => {
    process.env.APIFY_TOKENS = "";
    await expect(runActorWithFailover("actor", {})).rejects.toThrow("No Apify token");
  });
});

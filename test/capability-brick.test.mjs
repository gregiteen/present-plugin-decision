import test from "node:test";
import assert from "node:assert/strict";
import {
  createDecisionClient,
  evaluateConfidenceGate,
  selectUiBlocksDeterministic,
} from "../capability/index.mjs";

test("evaluateConfidenceGate abstains below threshold and selectUiBlocksDeterministic filters unauthorized operations", async () => {
  const high = evaluateConfidenceGate({ value: "approve_hold", confidence: 0.91, threshold: 0.8 });
  assert.equal(high.accepted, true);
  assert.equal(high.value, "approve_hold");

  const low = evaluateConfidenceGate({ value: "approve_hold", confidence: 0.55, threshold: 0.8 });
  assert.equal(low.accepted, false);
  assert.equal(low.abstained, true);

  const selected = selectUiBlocksDeterministic({
    candidates: [
      { key: "bandmgr:holds", surfaces: ["page"], operations: ["holds.read"], priority: 10 },
      { key: "bandmgr:settlement", surfaces: ["page"], operations: ["settlement.execute"], priority: 50 },
    ],
    allowedOperations: ["holds.read"],
  });
  assert.deepEqual(selected.map((b) => b.key), ["bandmgr:holds"]);

  const client = createDecisionClient({
    endpointUrl: "https://decisions.bandmgr.live/v1/decide",
    apiKey: "dec_key_1",
    model: "typed-router-v1",
    transport: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ choice: "hold_h1", confidence: 0.88 }),
    }),
  });
  const res = await client.decideChoice({ question: "Route pitch?", options: ["hold_h1", "pass"], threshold: 0.8 });
  assert.equal(res.ok, true);
  assert.equal(res.gate.accepted, true);
});

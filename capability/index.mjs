/**
 * Decision capability brick: confidence-gated typed outcome container,
 * deterministic model-less SSSS UI block selector, and transport-injected
 * typed decision evaluation client.
 *
 * Host-free. All endpoints, credentials, models, and transports are explicit.
 */

export function evaluateConfidenceGate({
  value,
  confidence,
  threshold = 0.7,
  fallbackValue = null,
} = {}) {
  if (typeof confidence !== "number" || !Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    throw new Error("confidence must be a finite number between 0 and 1");
  }
  if (typeof threshold !== "number" || !Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new Error("threshold must be a finite number between 0 and 1");
  }
  if (confidence >= threshold) {
    return {
      accepted: true,
      abstained: false,
      value,
      confidence,
      threshold,
    };
  }
  return {
    accepted: false,
    abstained: fallbackValue === null,
    value: fallbackValue,
    confidence,
    threshold,
  };
}

/**
 * Deterministic model-less SSSS UI block selector enforcing allowed operation scopes.
 */
export function selectUiBlocksDeterministic({
  candidates = [],
  allowedOperations = [],
  surface = "page",
  maxBlocks = 6,
} = {}) {
  if (!Array.isArray(candidates)) throw new Error("candidates must be an array");
  if (!Number.isInteger(maxBlocks) || maxBlocks < 1) {
    throw new Error("maxBlocks must be a positive integer");
  }
  const allowedSet = new Set(Array.isArray(allowedOperations) ? allowedOperations : []);
  const eligible = candidates.filter((block) => {
    if (!block || typeof block.key !== "string" || !block.key.trim()) return false;
    if (Array.isArray(block.surfaces) && !block.surfaces.includes(surface)) return false;
    const ops = Array.isArray(block.operations) ? block.operations : [];
    return ops.every((op) => allowedSet.has(op));
  });

  eligible.sort((a, b) => {
    const pa = Number.isFinite(a.priority) ? a.priority : 0;
    const pb = Number.isFinite(b.priority) ? b.priority : 0;
    if (pb !== pa) return pb - pa;
    return a.key.localeCompare(b.key);
  });

  return eligible.slice(0, maxBlocks);
}

export function createDecisionClient({ endpointUrl, apiKey, model, transport } = {}) {
  if (typeof endpointUrl !== "string" || !/^https:\/\/[^\s]+$/.test(endpointUrl.trim())) {
    throw new Error("endpointUrl must be an https:// URL");
  }
  if (typeof apiKey !== "string" || !apiKey.trim()) throw new Error("apiKey is required");
  if (typeof model !== "string" || !model.trim()) throw new Error("model is required");
  if (typeof transport !== "function") throw new Error("transport function is required");

  return {
    async decideChoice({ question, options = [], context = "", threshold = 0.7 } = {}) {
      if (typeof question !== "string" || !question.trim()) throw new Error("question is required");
      if (!Array.isArray(options) || options.length < 2) {
        throw new Error("options must contain at least 2 choices");
      }
      const response = await transport(endpointUrl.trim(), {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(15_000),
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: model.trim(),
          question: question.trim(),
          options,
          context,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        return { ok: false, status: response.status, error: data?.error || "provider_error" };
      }
      const choice = data?.choice ?? null;
      const confidence = Number(data?.confidence ?? 0);
      if (!options.includes(choice)) {
        return { ok: false, status: response.status, error: "invalid_choice_returned" };
      }
      return {
        ok: true,
        status: response.status,
        gate: evaluateConfidenceGate({ value: choice, confidence, threshold }),
      };
    },
  };
}

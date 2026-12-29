# Decision Capability Brick

Copy `capability/` into your application or vendor it via `scaffold-app --bricks decision`.

```js
import {
  evaluateConfidenceGate,
  selectUiBlocksDeterministic,
  createDecisionClient,
} from "./capability/index.mjs";

const blocks = selectUiBlocksDeterministic({
  candidates: availableBlocks,
  allowedOperations: ["holds.list", "offers.draft"],
  maxBlocks: 4,
});
```

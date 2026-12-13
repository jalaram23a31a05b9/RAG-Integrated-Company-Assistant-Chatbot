# RAG Integrated Company Assistant Chatbot

**Vennora Packs · Tara**<br>
[Open the live demo](https://vennora-packs.jalaram20072005.workers.dev) · [Try the Metro example](https://vennora-packs.jalaram20072005.workers.dev/products/metro) · [Read the return policy](https://vennora-packs.jalaram20072005.workers.dev/policies?version=1#RET-01)

Tara helps customers of a fictional backpack shop in Hyderabad. It answers questions in English, Telugu script and Romanized Telugu, and links policy answers to the exact version it used.

![Vennora backpack at sunset](https://vennora-packs.jalaram20072005.workers.dev/images/ghats.webp)

---

## Will my laptop fit?

A shopper opens the Metro 18L product page and selects **Ask Tara about this item**. The page sends the product ID with the question.

The Metro’s padded sleeve fits a laptop up to **15.6 inches**. Tara gets that limit from the selected product and links back to its specifications. The customer can ask a follow-up without typing the product name.

---

## A return request in Romanized Telugu

| Speaker | Live conversation |
| --- | --- |
| Customer | Naa bag 5 rojula mundu vachindi. Return cheyocha? |
| Tara | Meeru inka 7 rojula return gaduvulone unnaru. Bag vaadakunda, original tags alage unnaya? |
| Customer | Avunu, vaadaledu. Tags unnayi. |
| Tara | Meeru 7 rojullo return request pettachu. Final approval bag inspection meeda depend avuthundi. |

The bag arrived five days ago, is unused and still has its original tags. The customer may request a return review. Approval depends on inspection. [RET-01, version 1](https://vennora-packs.jalaram20072005.workers.dev/policies?version=1#RET-01)

---

## How Tara uses company policies

The React and TypeScript interface sends the question to a Cloudflare Worker. Retrieval-augmented generation (RAG) connects the language model to the published company records.

1. **Retrieve the evidence.** The Worker ranks D1 records by multilingual keywords, the selected product and the previous topic. For policy questions it sends up to three matches to Workers AI.
2. **Select the relevant answer.** The model returns structured JSON with the source, intent, missing facts and an approved answer format.
3. **Check the rule.** The Worker validates the source, calculates eligibility and fills in the approved wording in the customer’s language.
4. **Cite the source.** A versioned link opens the exact rule. If a fact is missing, Tara asks a follow-up.

The small catalogue uses keyword ranking and conversation context. It needs no vector database.

---

## Do you give student discounts?

> I can’t confirm that from our published information. You can ask for a review using the demo support form.

The published rules do not mention a student discount. Tara offers a support review. The customer decides whether to submit a fictional issue on the [contact page](https://vennora-packs.jalaram20072005.workers.dev/contact).

Only a confirmed submission creates a ticket. The reference works in the same browser session. An administrator can review and update the status.

---

## When does a new return policy apply?

In an isolated test, an admin edited the return window for an unused bag with its original tags.

| Policy state | Customer asks on day 8 |
| --- | --- |
| The 10-day change is a private draft | The active seven-day rule still applies. The return window is closed. |
| The admin publishes version 2 | The customer can request a review within ten days. |

The **live shop still uses seven days**. Earlier citations link to the policy version that applied when Tara answered.

---

## Small changes can reverse the answer

| Policy | First case | Second case |
| --- | --- | --- |
| Return | On day 7 the customer can request review. | On day 8 the standard return window has closed. |
| Damaged item | At 48 hours the customer can report damage with photos. | At 49 hours Tara suggests a support review and a warranty check. |
| Shipping in India | A discounted subtotal of ₹998 carries a ₹69 fee. | At ₹999 standard shipping is free. |

Delivery counts as day 0. Both return examples use an unused bag with original tags.

---

## All 17 live chat checks passed

**13 answers used Workers AI.** The Worker validated each model selection against the retrieved records.

**4 answers used policy search.** They covered a missing delivery time, an unsupported discount, a request to override the return limit and a question about cricket.

The release also passed **47 automated tests** and loaded all **13 page routes**. These results describe the specific cases tested. Model availability and customer wording can affect later answers.

[Try Tara](https://vennora-packs.jalaram20072005.workers.dev) · [Browse the company policies](https://vennora-packs.jalaram20072005.workers.dev/policies)

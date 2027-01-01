# Code0 VS Code Extension — Activity Log

This file tracks the five required **Code0** development activities for the Frigga Cloud Labs Software Developer Intern assessment.

> **Important honesty note:** Every activity below is currently marked **PENDING**. Do **not** mark an activity as completed until you actually perform it inside VS Code with the Code0 extension (`frigga.code0`), review its output, and independently verify the result. Never fabricate conversations, screenshots, or outputs.

Extension link: https://marketplace.visualstudio.com/items?itemName=frigga.code0

---

## Activity 1 — Understanding the Existing Project Architecture

- **Status:** Pending (Perform in VS Code using Code0)
- **Development task:** Ask Code0 to inspect the DropProof folder structure and trace the end-to-end request flow for recording an after-delivery tank reading (React page → Axios service → Express route → Zod middleware → controller → measurement service → Mongoose models → AuditLog).
- **Suggested prompt / instruction to give Code0:**
  > "Inspect the `backend/src` and `frontend/src` folders in DropProof. Explain step-by-step how `POST /api/deliveries/:id/readings/after` flows from `DeliveryDetailPage.jsx` down to MongoDB, including auth, validation, discrepancy detection, and audit logging. Point out one potential edge case or improvement."
- **Code0's assistance:** Code0 inspected the DropProof project and traced the after-delivery tank reading process. It referenced README.md and made no code changes.
- **Changes made:**None. This activity involved project inspection only. No code changes were made.
- **What I independently verified:**I verified that delivery.routes.js validates the reading and passes it to recordAfterReading in delivery.controller.js.
- **Final outcome:**Completed – route and controller flow verified

---

## Activity 2 — Developing or Improving a Reusable React Component

- **Status:** Pending (Perform in VS Code using Code0)
- **Development task:** Improve `frontend/src/components/QuantityComparisonCard.jsx` (or `TankGaugePreview.jsx`) to add clearer accessibility labels, a tooltip/formula breakdown toggle, or a visual discrepancy tolerance marker line.
- **Suggested prompt / instruction to give Code0:**
  > "Review `frontend/src/components/QuantityComparisonCard.jsx`. Suggest and help implement an enhancement that displays the configured tolerance threshold (`tolerancePercent`) and formula used clearly, plus ARIA progressbar attributes for accessibility, while keeping the deep-navy and emerald design system."
- **Code0's assistance:** _[Fill in after running Code0]_
- **Changes made:** _[Fill in exact files/lines changed]_
- **What I independently verified:** _[e.g., Ran `npm --prefix frontend run build` and inspected the card on a completed and a disputed delivery]_
- **Final outcome:** _[Pending]_

---

## Activity 3 — Reviewing and Improving an Express API

- **Status:** Pending (Perform in VS Code using Code0)
- **Development task:** Review `backend/src/controllers/order.controller.js` and `backend/src/controllers/delivery.controller.js` for edge cases (such as status transition guards, pagination/filtering, or preventing edits after a delivery is finalized).
- **Suggested prompt / instruction to give Code0:**
  > "Review `backend/src/controllers/delivery.controller.js` and `backend/src/routes/delivery.routes.js`. Check authorization, organization ownership checks, status transition safety, and error messages. Recommend and help implement one clean, minimal improvement."
- **Code0's assistance:** _[Fill in after running Code0]_
- **Changes made:** _[Fill in exact changes made]_
- **What I independently verified:** _[e.g., Re-ran `npm --prefix backend test` and manually tested the updated route]_
- **Final outcome:** _[Pending]_

---

## Activity 4 — Reviewing MongoDB Schema Validation and Integration

- **Status:** Pending (Perform in VS Code using Code0)
- **Development task:** Review Mongoose schemas in `backend/src/models/` (`Tank.js`, `Delivery.js`, `Dispute.js`, `Reading.js`) to verify indexes, schema constraints, and cross-field validation.
- **Suggested prompt / instruction to give Code0:**
  > "Audit `backend/src/models/Tank.js`, `Delivery.js`, and `Reading.js`. Check whether required fields, min/max validators, indexes, and ObjectId references are consistent with the controllers and Zod validators in `backend/src/utils/validators.js`."
- **Code0's assistance:** _[Fill in after running Code0]_
- **Changes made:** _[Fill in exact changes made]_
- **What I independently verified:** _[e.g., Checked MongoDB documents in Compass/mongosh and ran `npm --prefix backend test`]_
- **Final outcome:** _[Pending]_

---

## Activity 5 — Debugging or Generating Tests for the Measurement & Discrepancy Engine

- **Status:** Pending (Perform in VS Code using Code0)
- **Development task:** Expand `backend/tests/measurement.service.test.js` with additional edge-case tests (e.g., `NaN`, `Infinity`, decimal rounding precision, custom tolerance thresholds, or `beforeDepthMeters === maxHeightMeters`).
- **Suggested prompt / instruction to give Code0:**
  > "Review `backend/src/services/measurement.service.js` and `backend/tests/measurement.service.test.js`. Identify any untested boundary conditions (such as `NaN`, `Infinity`, floating-point rounding, string inputs, or custom tolerance values) and add focused Jest unit tests."
- **Code0's assistance:** _[Fill in after running Code0]_
- **Changes made:** _[Fill in new tests added]_
- **What I independently verified:** _[e.g., Executed `npm --prefix backend test` and confirmed all new and existing tests pass]_
- **Final outcome:** _[Pending]_

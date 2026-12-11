# Worked example: the ASCA instance

How the generic method in `SKILL.md` step 3 played out for one real paper:
Zhu, Yang & Ma, "An Anonymous Smart Contract Access Control Scheme Based on
Group Signatures" (BWTAC 2025), cloned from a collective-robot report site.
Use the *shape* — skeleton, mapping, slip hunt — never the content.

## The skeleton extracted from the paper

1. **Problem**: access control on a ledger names the caller (Ethereum
   addresses, Fabric certificates, Corda identities), leaking identity;
   a regulated exchange still must audit and revoke.
2. **Tools**: bilinear pairings `e(P_1^a, P_2^b) = e(P_1, P_2)^{ab}` (the
   product of two hidden exponents is checkable), group signatures (a member
   signs for the group; a designated opener can name the signer),
   Fiat–Shamir (`R = a^r`, `c = H(y, R)`, `s_r = r + c·x`).
3. **Construction**: keys `U = P_1^u`, `V = P_1^v`, `W = U^v = V^u = P_1^{uv}`,
   `Y = P_2^γ`; token `K = P_u^{1/(k+γ)}`; credential
   `(T_1, T_2, T_3, R_1, R_2, π)`; acceptance test `e(R_1, Y) = e(R_2, P_2)`.
4. **Procedures**: NIZK verification (`A_1..A_4`, responses
   `s_α, s_β, s_μ`, challenge recomputation); TEE opening
   `K' = T_3 / (T_1^v · T_2^u)`; revocation by list after opening.
5. **Claims & costs**: anonymity vs outsiders, unforgeability,
   traceability; constant-size credential and O(1) pairings vs O(n) identity
   lists; MIRACL-on-BLS12-381 numbers quoted, never re-invented.

## Slips found (each became a Caution callout)

- `P_2` is placed in `G_1` at setup but used in `G_2` later; equations need
  `P_2 ∈ G_2`. Adopted `q` for group order after the paper mixes `N` and an
  undefined `p`, and said so in the text.
- Opening is a TEE trust assumption, not a cryptographic proof.
- "Full anonymity" holds against observers, not against the opener; the
  pseudonym travels in cleartext, so calls link under one pseudonym.

## How the skeleton mapped to four reports

| report | slug | layer |
|---|---|---|
| 01 | `01-foundations-bilinear-fiat-shamir` | the two tools, from their equations |
| 02 | `02-asca-construction` | setup → authorize → invoke, one toy example |
| 03 | `03-verification-opening-revocation` | recompute, open, revoke |
| 04 | `04-security-and-performance` | claims at supported strength, measured costs, tradeoff |

## Figures chosen per report

| report | ids | what the reader does |
|---|---|---|
| 01 | `canvas-bilinear-grid`, `canvas-bilinear-keys` | read a mod-11 product table; drag `u`, `v`, `γ` and watch `U, V, W, Y` |
| 02 | `canvas-asca-architecture`, `canvas-asca-invoke` | step issuer → TEE → contract → observer; drag `k`, `γ` |
| 03 | `canvas-asca-nizk`, `canvas-asca-opening` | step the four proof rows; drag `u`, `v` and watch `K'` collapse to `K` |
| 04 | `canvas-asca-cost`, `canvas-asca-fabric` | compare O(1) vs O(n); step the two check lists |

Toy discipline that made the computational figures honest: a toy group of
order 11 inside `F_23^*`, disclosed in every caption that computes with it,
never presented as BLS12-381 output.

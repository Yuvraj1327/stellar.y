# Project Status

## Contract (Phase 1) ✅ COMPLETE

**Crowdfund Contract** — `contract/contracts/contract/src/lib.rs`
- Campaign creation (with auth, deadline validation, goal > 0)
- Pledge tokens to campaigns (token transfers via `token::Client`)
- Claim funds after deadline if goal met
- Refund backers if goal not met
- View functions: `get_campaign`, `get_pledge`, `total_campaigns`
- Events: create, pledge, claim, refund

**Tests** — `contract/contracts/contract/src/test.rs`
- 10 passing tests covering all scenarios
- Uses `env.mock_all_auths()`, `Address::generate()`, Ledger manipulation
- Includes edge cases: past deadline, early claim, after-claim, refund

## Client (Phase 2) ❌ NOT STARTED

`client/` is a default Next.js 16.2.6 scaffold with:
- No `hooks/contract.ts`
- No `components/Contract.tsx`
- No `packages/contract/` (no bindings generated)
- No stellar/freighter SDK dependencies

## Next Steps

1. Deploy contract to testnet
2. Get contract address (C...)
3. Generate TypeScript bindings
4. Build client integration

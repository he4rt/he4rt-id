# Integrations

Put each external provider in `crates/integrations/integration-<provider>/`. Keep provider authentication, HTTP calls, request signing, vendor payloads, response decoding and provider errors here. Keep business decisions in the owning domain.

## Choose one dependency direction per capability

- For a concrete client, the domain may call the standalone integration from an action or job. Keep that client independent of domains. Keep vendor types out of the domain's public API.
- When providers must be interchangeable or the domain needs isolation, define a trait in the consuming domain’s `src/contracts` module or the shared infrastructure channel’s `contracts` module. Define its inputs, outputs and failures in business terms. The integration imports this API and implements the trait. The contract owner never imports the implementing crate.
- Select the implementation in the root application. Register the binding through the application or the selected provider following [architecture.md](architecture.md). Avoid registering competing implementations for one contract.
- For example, `banking` can own `PaymentGateway`. Both `integration-starkbank` and `integration-dakota` can implement it. Panels call a banking operation and remain independent of the vendor.

## Provider code

- Use `src/client.rs` for transport, `src/data` for provider-specific payloads and a focused adapter such as `src/gateway.rs` for contract translation. Add only the modules the provider needs.
- Read credentials through Laravel configuration. Keep secrets and raw provider payloads out of logs, workflow names and identifiers.
- Preserve the difference between a business refusal, a transient failure and an unknown outcome. A timeout can occur after the provider accepted the operation. Pass through idempotency keys and reconcile uncertain results before repeating a side effect.

## Webhooks

- Register incoming application endpoints outside the panels in `src/routes/`. Put provider-specific verification and decoding in the integration.
- Verify the sender and correlate the callback to the intended operation before changing state. Handle duplicates and stale callbacks safely.
- Translate the verified message into an action of the owning domain or shared channel, or a typed workflow result. Only the domain decides the business outcome. Follow [workflows.md](workflows.md) for early delivery, wait tokens and replay.

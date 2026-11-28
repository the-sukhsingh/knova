# Flagsmith SDK integration

## SDK selection

| Context | Mode | Key |
|---|---|---|
| Browser / mobile | Remote only | Client-side env key (public) |
| Long-lived server | Remote or local | Server-side env key (secret) |
| Serverless / short-lived | Remote or Edge Proxy | Server key on proxy; client key to proxy |

Inspect the installed SDK version before writing code — method names, options and return types differ across languages and versions.

## JavaScript client (`@flagsmith/flagsmith`)

```javascript
import flagsmith from '@flagsmith/flagsmith';

await flagsmith.init({
  environmentID: '<CLIENT_SIDE_ENVIRONMENT_KEY>',
  defaultFlags: { new_checkout: { enabled: false } },
  cacheFlags: true,         // persist to localStorage
  enableAnalytics: true,
  onChange: () => { /* flags updated */ },
  onError: (err) => { /* handle; defaultFlags/cache cover critical paths */ },
});
```

Key APIs: `hasFeature(name)` · `getValue(name, { fallback, json })` · `identify(id, traits?)` · `logout()` · `getFlags()` · `getAllFlags()` · `getState()` / `setState()` (SSR) · `setTrait` / `setTraits` / `incrementTrait` · `defaultFlags` / `cacheFlags` / `onError`.

### React

```tsx
import { FlagsmithProvider, useFlags, useFlagsmithLoading } from '@flagsmith/flagsmith/react';

function App() {
  return (
    <FlagsmithProvider
      environmentID="<CLIENT_SIDE_ENVIRONMENT_KEY>"
      options={{ defaultFlags: { dark_mode: { enabled: false } } }}
    >
      <Checkout />
    </FlagsmithProvider>
  );
}

function Checkout() {
  const { new_checkout_flow } = useFlags(['new_checkout_flow']);
  const { isLoading } = useFlagsmithLoading();
  if (isLoading) return <Spinner />;
  return new_checkout_flow.enabled ? <NewCheckout /> : <LegacyCheckout />;
}
```

Also: `useFlagsmith()` for SDK actions · `useExperiment(name)` records experiment exposure on render.

### Next.js / SSR

Call `flagsmith.getServerSideProps` (or equivalent) on the server; pass state as a prop; call `flagsmith.setState(serverState)` on the client. Never share a mutable singleton identity across concurrent requests — use a fresh instance or stateless evaluation API per request.

## Node.js (`@flagsmith/nodejs`)

```javascript
import Flagsmith from '@flagsmith/nodejs';

const client = new Flagsmith({
  environmentKey: process.env.FLAGSMITH_SERVER_KEY,
  enableLocalEvaluation: true,
  environmentRefreshIntervalSeconds: 60,
  defaultFlagHandler: (name) => ({ enabled: false, value: null }),
});
await client.init(); // await before serving requests

const flags = await client.getEnvironmentFlags();
const identityFlags = await client.getIdentityFlags('user-123', { plan: 'pro' });
console.log(identityFlags.isFeatureEnabled('advanced_search'));
```

## Python (`flagsmith`)

```python
from flagsmith import Flagsmith
from flagsmith.models import DefaultFlag

client = Flagsmith(
    environment_key=os.environ['FLAGSMITH_SERVER_KEY'],
    enable_local_evaluation=True,
    environment_refresh_interval_seconds=60,
    default_flag_handler=lambda name: DefaultFlag(enabled=False, value=None),
)

flags = client.get_environment_flags()
identity_flags = client.get_identity_flags('user-123', traits={'plan': 'pro', 'age': 30})
print(identity_flags.is_feature_enabled('advanced_search'))
```

For short-lived scripts: use remote evaluation or `EventProcessorConfig(max_buffer_items=1)` for event flushing.

## Java

```java
FlagsmithClient client = FlagsmithClient.newBuilder()
        .setApiKey("SERVER_SIDE_ENVIRONMENT_KEY")
        .withLocalEvaluation(true)
        .build();

Flags flags = client.getEnvironmentFlags();
Flags identityFlags = client.getIdentityFlags("user-123", Map.of("plan", "pro"));
```

## Go

```go
import flagsmith "github.com/Flagsmith/flagsmith-go-client/v3"

client, _ := flagsmith.NewClient("SERVER_SIDE_ENVIRONMENT_KEY",
    flagsmith.WithLocalEvaluation(context.Background()))

flags, _ := client.GetEnvironmentFlags(context.Background())
traits := []*flagsmith.Trait{{TraitKey: "plan", TraitValue: "pro"}}
identityFlags, _ := client.GetIdentityFlags(context.Background(), "user-123", traits)
```

## Flutter

```dart
await Flagsmith(
  config: FlagsmithConfig(baseURI: 'https://edge.api.flagsmith.com/api/v1/'),
  apiKey: '<CLIENT_SIDE_ENVIRONMENT_KEY>',
).initialize();
final isEnabled = await flagsmith.hasFeatureFlag('dark_mode');
```

## .NET / C#

```csharp
var client = FlagsmithClient.Create("SERVER_SIDE_ENVIRONMENT_KEY");
var flags = await client.GetEnvironmentFlags();
var identityFlags = await client.GetIdentityFlags("user-123",
    new List<ITrait> { new Trait("plan", "pro") });
```

## Ruby

```ruby
$client = Flagsmith::Client.new(
  environment_key: ENV.fetch('FLAGSMITH_SERVER_KEY'),
  enable_local_evaluation: true,
)
identity_flags = $client.get_identity_flags('user-123', { plan: 'pro' })
```

## Edge Proxy

Self-host the proxy with the server-side key; point client SDKs at the proxy URL using only the client-side key.

```javascript
// JS client → Edge Proxy
await flagsmith.init({
  environmentID: '<CLIENT_SIDE_ENVIRONMENT_KEY>',
  api: 'https://your-edge-proxy.example.com/api/v1/',
});
```

```python
# Python SDK → Edge Proxy
client = Flagsmith(environment_key="...", api="https://your-edge-proxy.example.com/api/v1/")
```

Consult the Edge Proxy deployment docs for Docker / Kubernetes config, health checks, and secret injection.

## Local evaluation notes

- Downloads the environment document once; refreshes on a configurable interval (default 60 s).
- **Does not persist** identity/trait updates — supply the full trait set on every call.
- Identity overrides require the Environment SDK setting to be enabled.
- Not suitable for serverless; use remote evaluation or Edge Proxy instead.

## Caching and offline

| Pattern | Mechanism |
|---|---|
| Client-side persistence | `cacheFlags: true` → localStorage; resolves from cache on next init |
| Offline / cold-start | `defaultFlags` / `defaultFlagHandler` / offline handler (all SDKs) |
| SSR hydration | `getState()` server → `setState()` client; avoids second round-trip |
| High-traffic server | Local evaluation mode or shared in-memory cache for flags response |

## Trait security

The _Prevent client SDKs from setting traits_ project setting blocks trait writes from client SDKs. When enabled, only server-side SDKs may write traits. Adjust based on segment rule sensitivity and trust model.

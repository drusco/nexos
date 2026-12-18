import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Implements the `ownKeys` trap for a Proxy, intercepting key enumeration
 * (`Object.keys`, `for...in`, `Reflect.ownKeys`, etc.).
 *
 * Emits a cancelable `"ownKeys"` event. When a listener calls
 * `event.preventDefault()` and returns a list of strings/symbols, that list is
 * returned instead of the target's own keys. In case of prevention, a listener
 * may:
 * - hide configurable own keys from enumeration,
 * - add virtual keys (while the target is extensible),
 * - reorder keys.
 *
 * Non-configurable keys cannot be hidden, and a non-extensible target requires
 * the exact key list. The engine enforces these invariants and throws a
 * `TypeError` for violations, so they are not re-validated here.
 */
export default function ownKeys(wrapper: nx.ProxyWrapper) {
  return (target: object): nx.ObjectKey[] => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], nx.ObjectKey[]>>();

    const event = new ProxyEvent("ownKeys", {
      target: proxy,
      data: {
        target,
        result: deferred.promise,
      },
    }) as nx.ProxyOwnKeysEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      // Return the listener-supplied key list; the engine validates it.
      return resolveWith(deferred.resolve, event.returnValue);
    }

    // Return the proxy target own keys.
    return resolveWith(deferred.resolve, Reflect.ownKeys(target));
  };
}

import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Implements the `deleteProperty` trap for a Proxy, allowing interception of property deletions.
 *
 * Emits a cancelable `"deleteProperty"` event to provide hooks for external control or monitoring.
 * If the event is prevented, deletion is skipped and returns `false`.
 *
 * Otherwise the deletion is forwarded to `Reflect.deleteProperty` and its boolean result is
 * returned. Returning `false` (e.g. for a non-configurable, frozen, or sealed property) lets
 * the engine throw a `TypeError` only in strict mode; in sloppy mode it silently fails.
 */
export default function deleteProperty(wrapper: nx.ProxyWrapper) {
  return (target: object, property: nx.ObjectKey): boolean => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], boolean>>();

    const event = new ProxyEvent("deleteProperty", {
      target: proxy,
      data: {
        target,
        property,
        result: deferred.promise,
      },
    }) as nx.ProxyDeletePropertyEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      // Prevent property deletion
      return resolveWith(deferred.resolve, false);
    }

    // Forward the deletion and return its boolean result.
    return resolveWith(
      deferred.resolve,
      Reflect.deleteProperty(target, property),
    );
  };
}

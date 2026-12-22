import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";
import ProxyWrapper from "../utils/ProxyWrapper.js";

/**
 * Implements the `get` trap for a Proxy, enabling interception of property access.
 *
 * Emits a cancelable `"get"` event to allow listeners to modify or override the result.
 * If the event is prevented, the resolved `returnValue` is returned instead.
 *
 * For proxies with a real (traceable) target, property access follows the standard
 * Proxy `get` behavior: `Reflect.get(target, property, receiver)` is used, returning
 * `undefined` for missing properties and forwarding the `receiver` so getters see the
 * proxy as `this`.
 *
 * For sandboxed proxies (no target), an existing value is returned; otherwise a new
 * sub-proxy is lazily created.
 *
 * Ensures all outcomes are funneled through a deferred promise resolution for consistency.
 */
export default function get(wrapper: nx.ProxyWrapper) {
  return (
    target: object,
    property: nx.ObjectKey,
    receiver: unknown,
  ): unknown => {
    const { proxy, manager, traceable } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], unknown>>();

    const event = new ProxyEvent("get", {
      target: proxy,
      data: {
        target,
        property,
        receiver,
        result: deferred.promise,
      },
    }) as nx.ProxyGetEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      return resolveWith(deferred.resolve, event.returnValue);
    }

    // Real targets follow the standard Proxy `get` default (undefined when missing).
    if (traceable) {
      return resolveWith(
        deferred.resolve,
        Reflect.get(target, property, receiver),
      );
    }

    // Sandbox: return the existing value, else lazily create a sub-proxy.
    if (Reflect.has(target, property)) {
      return resolveWith(
        deferred.resolve,
        Reflect.get(target, property, receiver),
      );
    }

    // Create a new managed proxy.
    if (manager) {
      return resolveWith(deferred.resolve, manager.create());
    }

    // Create a new unmanaged proxy.
    return resolveWith(deferred.resolve, new ProxyWrapper().proxy);
  };
}

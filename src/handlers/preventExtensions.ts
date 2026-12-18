import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Implements the `preventExtensions` trap for a Proxy.
 *
 * Emits a cancelable `"preventExtensions"` event. When a listener calls
 * `event.preventDefault()`, the operation is cancelled and the trap returns `false`
 * (extensions were not prevented). Otherwise the trap returns
 * `Reflect.preventExtensions(target)`.
 */
export default function preventExtensions(wrapper: nx.ProxyWrapper) {
  return (target: object): boolean => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], boolean>>();

    const event = new ProxyEvent("preventExtensions", {
      target: proxy,
      data: {
        target,
        result: deferred.promise,
      },
    }) as nx.ProxyPreventExtensionsEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      // Cancel: report that extensions were not prevented.
      return resolveWith(deferred.resolve, false);
    }

    return resolveWith(deferred.resolve, Reflect.preventExtensions(target));
  };
}

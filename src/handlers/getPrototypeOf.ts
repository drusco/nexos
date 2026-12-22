import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Implements the `getPrototypeOf` trap for a Proxy.
 *
 * Emits a cancelable `"getPrototypeOf"` event. When a listener calls
 * `event.preventDefault()` and returns an object (or `null`), that value is returned
 * instead of `Reflect.getPrototypeOf(target)`. In case of prevention, a listener may
 * report a different prototype.
 *
 * The returned value must be an object or `null`; the engine enforces this and throws
 * a `TypeError` for violations, so it is not re-validated here.
 */
export default function getPrototypeOf(wrapper: nx.ProxyWrapper) {
  return (target: object): object => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], object>>();

    const event = new ProxyEvent("getPrototypeOf", {
      target: proxy,
      data: {
        target,
        result: deferred.promise,
      },
    }) as nx.ProxyGetPrototypeOfEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      // Return the listener-supplied prototype; the engine validates it.
      return resolveWith(deferred.resolve, event.returnValue);
    }

    return resolveWith(
      deferred.resolve,
      Reflect.getPrototypeOf(target) as object,
    );
  };
}

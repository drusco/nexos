import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Implements the `has` trap for a Proxy (the `in` operator).
 *
 * Emits a cancelable `"has"` event. When a listener calls `event.preventDefault()`
 * and returns a value, that value is returned (the engine coerces it to a boolean)
 * instead of `Reflect.has(target, property)`. In case of prevention, a listener
 * may report a configurable property as absent, or a virtual property as present.
 *
 * A non-configurable own property cannot be reported as absent. The engine
 * enforces this invariant and throws a `TypeError` for violations, so it is not
 * re-validated here.
 */
export default function has(wrapper: nx.ProxyWrapper) {
  return (target: object, property: nx.ObjectKey): boolean => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], boolean>>();

    const event = new ProxyEvent("has", {
      target: proxy,
      data: {
        target,
        property,
        result: deferred.promise,
      },
    }) as nx.ProxyHasEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      // Return the listener-supplied value; the engine coerces it to a boolean
      // and enforces the non-configurable invariant.
      return resolveWith(deferred.resolve, event.returnValue);
    }

    return resolveWith(deferred.resolve, Reflect.has(target, property));
  };
}

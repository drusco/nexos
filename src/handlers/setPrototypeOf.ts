import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Implements the `setPrototypeOf` trap for a Proxy.
 *
 * Emits a cancelable `"setPrototypeOf"` event. When a listener calls
 * `event.preventDefault()` and returns a prototype (object or `null`), that value
 * replaces the prototype being set. In case of prevention, a listener may set a
 * different prototype.
 *
 * The prototype must be an object or `null`; `Reflect.setPrototypeOf` (and the engine)
 * throw a `TypeError` otherwise, so it is not re-validated here.
 */
export default function setPrototypeOf(wrapper: nx.ProxyWrapper) {
  return (target: object, prototype: object | null): boolean => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], boolean>>();
    let finalPrototype: unknown = prototype;

    const event = new ProxyEvent("setPrototypeOf", {
      target: proxy,
      data: {
        target,
        prototype,
        result: deferred.promise,
      },
    }) as nx.ProxySetPrototypeOfEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      finalPrototype = event.returnValue;
    }

    if (finalPrototype === undefined) {
      return resolveWith(deferred.resolve, false);
    }

    return resolveWith(
      deferred.resolve,
      Reflect.setPrototypeOf(target, finalPrototype as object | null),
    );
  };
}

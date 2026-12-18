import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import ProxyError from "../utils/ProxyError.js";
import ProxyWrapper from "../utils/ProxyWrapper.js";
import { createDeferred, resolveWith, rejectWith } from "../utils/deferred.js";
import isTraceable from "../utils/isTraceable.js";

/**
 * Creates a `construct` trap handler for a Proxy, enabling interception and custom handling
 * of object instantiation via the `new` keyword. This trap emits a `ProxyEvent` of type `"construct"`,
 * allowing listeners to override or observe constructor behavior.
 *
 * If the event is canceled using `event.preventDefault()`, the provided `returnValue` is used—
 * but only if it is an object (traceable). Otherwise, a `ProxyError` is thrown to align with
 * JavaScript's Proxy invariants for constructor traps.
 *
 * If the proxied target is a traceable constructor function, it is invoked via `Reflect.construct`,
 * forwarding the `newTarget` so `new.target` and prototype wiring are correct. Any errors during
 * instantiation are caught and wrapped in a `ProxyError`.
 *
 * If no override is applied and the target isn't directly traceable, a new proxy instance is returned.
 *
 */
export default function construct(wrapper: nx.ProxyWrapper) {
  return (
    target: nx.FunctionLike,
    args: unknown[] = [],
    newTarget: nx.FunctionLike,
  ): object => {
    const { proxy, manager, traceable } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], object>>();

    const event = new ProxyEvent("construct", {
      target: proxy,
      data: {
        target,
        args,
        newTarget,
        result: deferred.promise,
      },
    }) as nx.ProxyConstructEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      if (isTraceable(event.returnValue)) {
        // return value from the prevented event
        const returnValue = event.returnValue;
        return resolveWith(deferred.resolve, returnValue);
      }
      return rejectWith(
        deferred.resolve,
        new ProxyError(
          'Cannot return non-object on "construct" proxy trap',
          proxy,
        ),
      );
    }

    if (traceable && typeof target === "function") {
      // return instance from the traceable constructor target
      try {
        const result = Reflect.construct(target, args, newTarget);
        return resolveWith(deferred.resolve, result);
      } catch (error) {
        return rejectWith(
          deferred.resolve,
          new ProxyError(error.message, proxy),
        );
      }
    }

    // create a new managed proxy
    if (manager) {
      return resolveWith(deferred.resolve, manager.create());
    }

    // create a new unmanaged proxy
    return resolveWith(deferred.resolve, new ProxyWrapper().proxy);
  };
}

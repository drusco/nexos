import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, rejectWith, resolveWith } from "../utils/deferred.js";
import ProxyWrapper from "../utils/ProxyWrapper.js";

/**
 * Creates a `construct` trap handler for a Proxy, enabling interception and custom handling
 * of object instantiation via the `new` keyword. This trap emits a `ProxyEvent` of type `"construct"`,
 * allowing listeners to override or observe constructor behavior.
 *
 * If the event is prevented, the listener's `returnValue` is returned. The engine enforces
 * that it is an object and throws a `TypeError` otherwise.
 *
 * If the proxied target is a traceable constructor function, it is invoked via
 * `Reflect.construct`, forwarding the `newTarget`. If the constructor throws, the original
 * error propagates unchanged (the result promise is rejected with it).
 *
 * If no override is applied and the target isn't directly traceable, a new proxy instance is returned.
 */
export default function construct(wrapper: nx.ProxyWrapper) {
  return (
    target: object,
    args: unknown[],
    // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
    newTarget: Function,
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
      // Return the listener-supplied value; the engine enforces it is an object.
      return resolveWith(deferred.resolve, event.returnValue);
    }

    if (traceable && typeof target === "function") {
      // Return the instance from the traceable constructor target.
      try {
        const result = Reflect.construct(target, args, newTarget);
        return resolveWith(deferred.resolve, result);
      } catch (error) {
        // Propagate the constructor's own error unchanged, but still reject
        // the event's result promise.
        return rejectWith(deferred.resolve, error);
      }
    }

    // Create a new managed proxy.
    if (manager) {
      return resolveWith(deferred.resolve, manager.create());
    }

    // Create a new unmanaged proxy.
    return resolveWith(deferred.resolve, new ProxyWrapper().proxy);
  };
}

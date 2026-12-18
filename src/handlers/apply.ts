import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, rejectWith, resolveWith } from "../utils/deferred.js";
import ProxyWrapper from "../utils/ProxyWrapper.js";

/**
 * Creates an `apply` trap handler for a Proxy, enabling interception and custom handling
 * of function calls on proxied objects. This trap emits a `ProxyEvent` of type `"apply"`,
 * allowing listeners to override or observe function invocation behavior.
 *
 * If the event is prevented, the `returnValue` from the event is used instead of
 * invoking the target function.
 *
 * If the target is a traceable function, it is invoked via `Reflect.apply`. If the
 * target function throws, the original error propagates unchanged (the result promise
 * is rejected with it).
 *
 * If no applicable behavior is found, a fallback proxy instance is created and returned.
 */
export default function apply(wrapper: nx.ProxyWrapper) {
  return (
    target: nx.FunctionLike,
    thisArg: unknown = undefined,
    args: unknown[] = [],
  ): unknown => {
    const { proxy, manager, traceable } = wrapper;
    const deferred = createDeferred<nx.FunctionLike>();

    const event = new ProxyEvent("apply", {
      target: proxy,
      data: {
        target,
        thisArg,
        args,
        result: deferred.promise,
      },
    }) as nx.ProxyApplyEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      // Return the listener-supplied value.
      return resolveWith(deferred.resolve, event.returnValue);
    }

    if (traceable && typeof target === "function") {
      // Return the result from the traceable function target.
      try {
        const result = Reflect.apply(target, thisArg, args);
        return resolveWith(deferred.resolve, result);
      } catch (error) {
        // Propagate the target function's own error unchanged, but still
        // reject the event's result promise.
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

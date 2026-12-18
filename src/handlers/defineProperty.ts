import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Trap for handling `defineProperty` operations on the proxy.
 *
 * Emits a cancelable `proxy.defineProperty` event allowing listeners to:
 * - Prevent the property from being defined by calling `event.preventDefault()`
 * - Replace the property descriptor by returning a new one from the listener
 *
 * If not prevented, the descriptor is applied to the internal target or sandbox via
 * `Reflect.defineProperty` and its boolean result is returned. The engine enforces
 * the standard JavaScript invariants (e.g. non-extensibility, frozen objects).
 */
export default function defineProperty(wrapper: nx.ProxyWrapper) {
  return (
    target: object,
    property: nx.ObjectKey,
    descriptor: PropertyDescriptor,
  ): boolean => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], boolean>>();

    const event = new ProxyEvent("defineProperty", {
      target: proxy,
      data: {
        target,
        property,
        descriptor,
        result: deferred.promise,
      },
    }) as nx.ProxyDefinePropertyEvent;

    emitProxyEvent(wrapper, event);

    // If prevented, define with the listener-supplied descriptor (or cancel).
    if (event.defaultPrevented) {
      if (!event.returnValue) {
        return resolveWith(deferred.resolve, false);
      }

      return resolveWith(
        deferred.resolve,
        Reflect.defineProperty(target, property, event.returnValue),
      );
    }

    // Define on the target or sandbox.
    return resolveWith(
      deferred.resolve,
      Reflect.defineProperty(target, property, descriptor),
    );
  };
}

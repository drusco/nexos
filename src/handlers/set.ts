import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Trap for handling `set` operations on the proxy.
 *
 * Emits a `proxy.set` event allowing listeners to:
 * - Intercept property assignments on the proxy
 * - Optionally override the value by returning a replacement
 * - Prevent default behavior to provide a custom return value
 *
 * If not prevented, the assignment proceeds on either the sandbox or
 * the original target, following standard JavaScript semantics.
 *
 * The trap forwards the `receiver` to `Reflect.set` and returns its boolean
 * result. Returning `false` lets the engine throw a `TypeError` only in strict
 * mode (matching the Proxy spec); in sloppy mode the assignment silently fails.
 */
export default function set(wrapper: nx.ProxyWrapper) {
  return (
    target: object,
    property: nx.ObjectKey,
    value: unknown,
    receiver: unknown,
  ): boolean => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], boolean>>();
    let finalValue = value;

    const event = new ProxyEvent("set", {
      target: proxy,
      data: {
        target,
        property,
        value,
        receiver,
        result: deferred.promise,
      },
    }) as nx.ProxySetEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      finalValue = event.returnValue;
    }

    return resolveWith(
      deferred.resolve,
      Reflect.set(target, property, finalValue, receiver),
    );
  };
}

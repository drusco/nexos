import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Implements the `getOwnPropertyDescriptor` trap for a Proxy.
 *
 * Emits a cancelable `"getOwnPropertyDescriptor"` event. When a listener calls
 * `event.preventDefault()` and returns a descriptor (or `undefined`), that value
 * is returned instead of the target's own descriptor. In case of prevention, a
 * listener may replace the descriptor, report an existing property as absent
 * (`undefined`), or report a virtual property.
 *
 * The returned descriptor must remain compatible with the target's own property
 * and the non-extensible rules. The engine enforces these invariants and throws
 * a `TypeError` for violations, so they are not re-validated here.
 */
export default function getOwnPropertyDescriptor(wrapper: nx.ProxyWrapper) {
  return (target: object, property: nx.ObjectKey): PropertyDescriptor => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], PropertyDescriptor>>();
    const descriptor = Reflect.getOwnPropertyDescriptor(target, property);

    const event = new ProxyEvent("getOwnPropertyDescriptor", {
      target: proxy,
      data: {
        target,
        property,
        result: deferred.promise,
      },
    }) as nx.ProxyGetOwnPropertyDescriptorEvent;

    emitProxyEvent(wrapper, event);

    if (event.defaultPrevented) {
      // Return the listener-supplied descriptor (or undefined); the engine validates it.
      return resolveWith(
        deferred.resolve,
        event.returnValue as PropertyDescriptor,
      );
    }

    return resolveWith(deferred.resolve, descriptor as PropertyDescriptor);
  };
}

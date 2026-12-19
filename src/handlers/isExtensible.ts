import ProxyEvent from "../events/ProxyEvent.js";
import emitProxyEvent from "../utils/emitProxyEvent.js";
import { createDeferred, resolveWith } from "../utils/deferred.js";

/**
 * Implements the `isExtensible` trap for a Proxy.
 *
 * Emits a non-cancellable `"isExtensible"` event (observation only). The trap always
 * returns `Reflect.isExtensible(target)`: the spec requires the result to match the
 * target's extensibility, so a listener cannot override it.
 */
export default function isExtensible(wrapper: nx.ProxyWrapper) {
  return (target: object): boolean => {
    const { proxy } = wrapper;
    const deferred = createDeferred<nx.FunctionLike<[], boolean>>();

    const event = new ProxyEvent("isExtensible", {
      target: proxy,
      cancelable: false,
      data: {
        target,
        result: deferred.promise,
      },
    }) as nx.ProxyIsExtensibleEvent;

    emitProxyEvent(wrapper, event);

    return resolveWith(deferred.resolve, Reflect.isExtensible(target));
  };
}

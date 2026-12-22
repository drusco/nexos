import Nexo from "../Nexo.js";
import ProxyEvent from "../events/ProxyEvent.js";

describe("SetPrototypeOf Handler", () => {
  it("emits an event with custom data", async () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const wrapper = Nexo.wrap(proxy);
    const listener = jest.fn();
    const prototype = Array.prototype;

    nexo.events.on("proxy.setPrototypeOf", listener);
    wrapper.events.on("proxy.setPrototypeOf", listener);

    const result = Reflect.setPrototypeOf(proxy, prototype);

    const [event]: [nx.ProxySetPrototypeOfEvent] = listener.mock.lastCall!;
    const getResult: nx.FunctionLike = await event.data.result;

    expect(listener).toHaveBeenCalledTimes(2);
    expect(event).toBeInstanceOf(ProxyEvent);
    expect(event.name).toBe("proxy.setPrototypeOf");
    expect(event.cancelable).toBe(true);
    expect(event.target).toBe(proxy);
    expect(event.data.prototype).toBe(prototype);
    expect(result).toBe(true);
    expect(getResult()).toBe(true);
  });

  it("can prevent the default event behavior", async () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    const listener = jest.fn((event: nx.ProxySetPrototypeOfEvent) => {
      event.preventDefault();
      return null as unknown as object;
    });

    nexo.events.on("proxy.setPrototypeOf", listener);

    const result = Reflect.setPrototypeOf(proxy, Array.prototype);
    const [event]: [nx.ProxySetPrototypeOfEvent] = listener.mock.lastCall!;
    const getResult: nx.FunctionLike = await event.data.result;

    expect(result).toBe(true);
    expect(getResult()).toBe(true);
    expect(Reflect.getPrototypeOf(proxy)).toBeNull();
  });

  it("cannot replace the prototype with a non-object", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    nexo.events.on(
      "proxy.setPrototypeOf",
      (event: nx.ProxySetPrototypeOfEvent) => {
        event.preventDefault();
        return "non-object" as unknown as object;
      },
    );

    expect(() => {
      Reflect.setPrototypeOf(proxy, Array.prototype);
    }).toThrow(TypeError);

    expect(Reflect.getPrototypeOf(proxy)).toBeNull();
  });

  it("can set a new prototype on a sandboxed proxy", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const prototype = Array.prototype;

    const result = Reflect.setPrototypeOf(proxy, prototype);

    expect(result).toBe(true);
    expect(Reflect.getPrototypeOf(proxy)).toBe(prototype);
  });

  it("can set a new prototype on a proxy with target", () => {
    const nexo = new Nexo();
    const target = {};
    const proxy = nexo.create(target);
    const prototype = Array.prototype;

    const result = Reflect.setPrototypeOf(proxy, prototype);

    expect(result).toBe(true);
    expect(Reflect.getPrototypeOf(proxy)).toBe(prototype);
    expect(Reflect.getPrototypeOf(target)).toBe(prototype);
  });

  it("allows setting prototype to null", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const result = Reflect.setPrototypeOf(proxy, null);

    expect(result).toBe(true);
    expect(Reflect.getPrototypeOf(proxy)).toBe(null);
  });

  it("uses prototype returned by listener after preventDefault", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const proto = { x: true };

    nexo.events.on(
      "proxy.setPrototypeOf",
      (event: nx.ProxySetPrototypeOfEvent) => {
        event.preventDefault();
        return proto;
      },
    );

    const result = Reflect.setPrototypeOf(proxy, []);
    expect(result).toBe(true);
    expect(Reflect.getPrototypeOf(proxy)).toBe(proto);
  });

  it("ignores returnValue if preventDefault is not called", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const prototype = Array.prototype;

    nexo.events.on("proxy.setPrototypeOf", () => {
      return null as unknown as object; // should be ignored unless preventDefault is called
    });

    const result = Reflect.setPrototypeOf(proxy, prototype);
    expect(result).toBe(true);
    expect(Reflect.getPrototypeOf(proxy)).toBe(prototype);
  });

  it("can change the prototype of a function target", () => {
    const fn = function () {};
    const nexo = new Nexo();
    const proxy = nexo.create(fn);
    const proto = Object.prototype;

    const result = Reflect.setPrototypeOf(proxy, proto);
    expect(result).toBe(true);
    expect(Reflect.getPrototypeOf(proxy)).toBe(proto);
  });

  it("returns false when prevented without a replacement prototype", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    nexo.events.on(
      "proxy.setPrototypeOf",
      (event: nx.ProxySetPrototypeOfEvent) => {
        event.preventDefault();
      },
    );

    const result = Reflect.setPrototypeOf(proxy, Array.prototype);

    expect(result).toBe(false);
    expect(Reflect.getPrototypeOf(proxy)).toBeNull();
  });
});

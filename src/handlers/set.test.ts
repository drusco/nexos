import Nexo from "../Nexo.js";
import ProxyEvent from "../events/ProxyEvent.js";

describe("Set Hander", () => {
  it("emits an event with custom data", async () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const wrapper = Nexo.wrap(proxy);
    const listener = jest.fn();

    nexo.events.on("proxy.set", listener);
    wrapper.events.on("proxy.set", listener);

    proxy.foo = "bar";

    const [event]: [nx.ProxySetEvent] = listener.mock.lastCall!;
    const getOperationResult: nx.FunctionLike = await event.data.result;

    expect(listener).toHaveBeenCalledTimes(2);
    expect(event).toBeInstanceOf(ProxyEvent);
    expect(event.target).toBe(proxy);
    expect(event.name).toBe("proxy.set");
    expect(event.cancelable).toBe(true);
    expect(event.data.property).toBe("foo");
    expect(event.data.value).toBe("bar");
    expect(getOperationResult()).toBe(true);
  });

  it("can prevent the default event behavior on sandboxed proxies", async () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const replacement = "_sandboxed_";

    const listener = jest.fn((event: nx.ProxySetEvent) => {
      event.preventDefault();
      return replacement as unknown as boolean;
    });

    nexo.events.on("proxy.set", listener);

    proxy.foo = true;

    const [event]: [nx.ProxySetEvent] = listener.mock.lastCall!;
    const getEventResult: nx.FunctionLike = await event.data.result;

    expect(proxy.foo).toBe(replacement);
    expect(event.returnValue).toBe(replacement);
    expect(getEventResult()).toBe(true);
  });

  it("can prevent the default event behavior on proxies with target", async () => {
    const nexo = new Nexo();
    const proxy = nexo.create({ foo: false });
    const replacement = "_has_target_";

    const listener = jest.fn((event: nx.ProxySetEvent) => {
      event.preventDefault();
      return replacement as unknown as boolean;
    });

    nexo.events.on("proxy.set", listener);

    proxy.foo = true;

    const [event]: [nx.ProxySetEvent] = listener.mock.lastCall!;
    const getEventResult: nx.FunctionLike = await event.data.result;

    expect(proxy.foo).toBe(replacement);
    expect(event.returnValue).toBe(replacement);
    expect(getEventResult()).toBe(true);
  });

  it("returns false when setting a non-writable property fails", () => {
    const nexo = new Nexo();
    const target = {};
    Object.defineProperty(target, "foo", { value: null, writable: false });
    const proxy = nexo.create(target);

    expect(Reflect.set(proxy, "foo", true)).toBe(false);
    expect(Reflect.get(target, "foo")).toBeNull();
  });

  it("returns false when a prevented event provides a value that fails to set", () => {
    const nexo = new Nexo();
    const target = {};
    Object.defineProperty(target, "foo", { value: null, writable: false });
    const proxy = nexo.create(target);

    nexo.events.on("proxy.set", (event: nx.ProxySetEvent) => {
      event.preventDefault();
      return "replacement";
    });

    expect(Reflect.set(proxy, "foo", true)).toBe(false);
  });

  it("throws a TypeError in strict mode when the set fails", () => {
    const nexo = new Nexo();
    const target = {};
    Object.defineProperty(target, "foo", { value: null, writable: false });
    const proxy = nexo.create(target);

    const assign = new Function("p", '"use strict"; p.foo = 42;');

    expect(() => assign(proxy)).toThrow(TypeError);
  });

  it("silently fails in sloppy mode when the set fails", () => {
    const nexo = new Nexo();
    const target = {};
    Object.defineProperty(target, "foo", { value: null, writable: false });
    const proxy = nexo.create(target);

    const assign = new Function("p", "p.foo = 42;");

    expect(() => assign(proxy)).not.toThrow();
    expect(Reflect.get(target, "foo")).toBeNull();
  });

  it("forwards the receiver so setters see the proxy as `this`", () => {
    const seen: { self?: unknown; value?: unknown } = {};
    const proto = {
      set alias(value: unknown) {
        seen.self = this;
        seen.value = value;
      },
    };
    const target = Object.create(proto);
    const nexo = new Nexo();
    const proxy = nexo.create(target);

    proxy.alias = "Neo";

    expect(seen.self).toBe(proxy);
    expect(seen.value).toBe("Neo");
  });

  it("can set symbol properties", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const sym = Symbol("test");

    proxy[sym] = 42;

    expect(proxy[sym]).toBe(42);
  });

  it("sets the value on the target or sandbox", () => {
    const nexo = new Nexo();
    const sandbox = nexo.create();
    const target = nexo.create({ foo: 0 });

    sandbox.foo = 123;
    target.foo = 123;

    expect(target.foo).toBe(123);
    expect(sandbox.foo).toBe(123);
  });

  it("returns true when new property is added", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    const result = (proxy.foo = "bar");

    expect(proxy.foo === "bar").toBe(true);
    expect(result).toBe("bar");
  });
});

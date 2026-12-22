import Nexo from "../Nexo.js";

describe("DeleteProperty Handler", () => {
  it("emits a deleteProperty event with custom data", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const wrapper = Nexo.wrap(proxy);

    const listener = jest.fn();

    proxy.foo = true;

    nexo.events.on("proxy.deleteProperty", listener);
    wrapper.events.on("proxy.deleteProperty", listener);

    const result = Reflect.deleteProperty(proxy, "foo");

    const [event]: [nx.ProxyDeletePropertyEvent] = listener.mock.lastCall!;

    expect(result).toBe(true);
    expect(Object.hasOwn(proxy, "foo")).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(event.target).toBe(proxy);
    expect(event.cancelable).toBe(true);
    expect(event.data.property).toBe("foo");
    expect(event.data.target).not.toBeUndefined();
  });

  it("returns true when the property is deleted from a traceable target", () => {
    const nexo = new Nexo();
    const target = { foo: true };
    const proxy = nexo.create(target);
    const result = Reflect.deleteProperty(proxy, "foo");

    expect(result).toBe(true);
    expect(Object.hasOwn(proxy, "foo")).toBe(false);
  });

  it("returns true when the property is deleted from an untraceable target", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    proxy.foo = true;

    const result = Reflect.deleteProperty(proxy, "foo");

    expect(result).toBe(true);
    expect(Nexo.isProxy(proxy.foo)).toBe(true);
  });

  it("prevents the property deletion", async () => {
    const nexo = new Nexo();
    const target = { foo: true };
    const proxy = nexo.create(target);
    const listener = jest.fn((event: nx.ProxyDeletePropertyEvent) => {
      event.preventDefault();
    });

    nexo.events.on("proxy.deleteProperty", listener);

    const result = Reflect.deleteProperty(proxy, "foo");
    const [event]: [nx.ProxyDeletePropertyEvent] = listener.mock.lastCall!;
    const getResultFn: nx.FunctionLike<[], boolean> = await event.data.result;

    expect(result).toBe(false);
    expect(proxy.foo).toBe(true);
    expect(getResultFn()).toBe(false);
  });

  it("returns false when deletion is not possible on a proxy with a traceable target", () => {
    const nexo = new Nexo();
    const target = { foo: false };
    const proxy = nexo.create(target);

    Object.defineProperty(proxy, "foo", { value: true, configurable: false });

    expect(Reflect.deleteProperty(proxy, "foo")).toBe(false);
    expect(proxy.foo).toBe(true);
  });

  it("returns false when deletion is not possible on a proxy without a traceable target", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    Object.defineProperty(proxy, "foo", { value: true });

    expect(Reflect.deleteProperty(proxy, "foo")).toBe(false);
    expect(proxy.foo).toBe(true);
  });

  it("returns false when deletion is not possible due to freezing", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    proxy.foo = true;
    Object.freeze(proxy);

    expect(Reflect.deleteProperty(proxy, "foo")).toBe(false);
    expect(proxy.foo).toBe(true);
  });

  it("returns false when deletion is not possible due to sealing", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    proxy.foo = true;
    Object.seal(proxy);

    expect(Reflect.deleteProperty(proxy, "foo")).toBe(false);
    expect(proxy.foo).toBe(true);
  });

  it("throws a TypeError in strict mode when deletion fails", () => {
    const nexo = new Nexo();
    const target = {};
    Object.defineProperty(target, "foo", { value: 1, configurable: false });
    const proxy = nexo.create(target);

    const remove = new Function("p", '"use strict"; delete p.foo;');

    expect(() => remove(proxy)).toThrow(TypeError);
  });

  it("returns false in sloppy mode when deletion fails", () => {
    const nexo = new Nexo();
    const target = {};
    Object.defineProperty(target, "foo", { value: 1, configurable: false });
    const proxy = nexo.create(target);

    const remove = new Function("p", "return delete p.foo;");

    expect(remove(proxy)).toBe(false);
    expect(Reflect.get(target, "foo")).toBe(1);
  });
});

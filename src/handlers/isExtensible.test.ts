import Nexo from "../Nexo.js";

describe("IsExtensible Handler", () => {
  it("returns true when the sandbox object is extensible", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    expect(Reflect.isExtensible(proxy)).toBe(true);
  });

  it("returns true when the target object is extensible", () => {
    const nexo = new Nexo();
    const target = {};
    const proxy = nexo.create(target);

    expect(Reflect.isExtensible(proxy)).toBe(true);
  });

  it("returns false when the sandbox object is not extensible", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    Object.preventExtensions(proxy);

    expect(Reflect.isExtensible(proxy)).toBe(false);
  });

  it("returns false when the target object is not extensible", () => {
    const nexo = new Nexo();
    const target = {};
    const proxy = nexo.create(target);

    Object.preventExtensions(proxy);

    expect(Reflect.isExtensible(proxy)).toBe(false);
  });

  it("emits a non-cancellable 'proxy.isExtensible' event", async () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const wrapper = Nexo.wrap(proxy);
    const listener = jest.fn();

    nexo.events.on("proxy.isExtensible", listener);
    wrapper.events.on("proxy.isExtensible", listener);

    const result = Reflect.isExtensible(proxy);
    const [event]: [nx.ProxyIsExtensibleEvent] = listener.mock.lastCall!;
    const getResultFn: nx.FunctionLike = await event.data.result;

    expect(listener).toHaveBeenCalledTimes(2);
    expect(event.target).toBe(proxy);
    expect(event.name).toBe("proxy.isExtensible");
    expect(event.cancelable).toBe(false);
    expect(getResultFn()).toBe(result);
    expect(result).toBe(true);
  });

  it("ignores listener return values since the event is non-cancellable", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();
    const wrapper = Nexo.wrap(proxy);

    wrapper.events.on(
      "proxy.isExtensible",
      (event: nx.ProxyIsExtensibleEvent) => {
        event.preventDefault();
        return false;
      },
    );

    expect(Reflect.isExtensible(proxy)).toBe(true);
  });

  it("resolves from sandbox when the event is not prevented", () => {
    const nexo = new Nexo();
    const proxy = nexo.create();

    Object.preventExtensions(proxy);

    expect(Object.isExtensible(proxy)).toBe(false);
  });

  it("resolves from target when the event is not prevented", () => {
    const nexo = new Nexo();
    const target = {};
    const proxy = nexo.create(target);

    Object.preventExtensions(proxy);

    expect(Object.isExtensible(proxy)).toBe(false);
    expect(Object.isExtensible(target)).toBe(false);
  });
});

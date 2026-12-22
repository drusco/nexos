import isProxy from "../utils/isProxy.js";
import ProxyWrapper from "../utils/ProxyWrapper.js";
import ProxyManager from "./__mocks__/ProxyManager.js";

describe("Construct Handler", () => {
  let manager: nx.ProxyManager;

  beforeEach(() => {
    manager = ProxyManager();
  });

  it("emits a 'proxy.construct' event", async () => {
    const wrapper = new ProxyWrapper();
    const listener = jest.fn();

    wrapper.events.on("proxy.construct", listener);
    wrapper.setManager(manager);

    const args = ["foo", "bar"];
    const result = Reflect.construct(wrapper.proxy, args);

    const [event]: [nx.ProxyConstructEvent] = listener.mock.lastCall!;
    const getResult = await event.data.result;

    expect(listener).toHaveBeenCalledTimes(1);
    expect(manager.events.emit).toHaveBeenCalledWith("proxy.construct", event);
    expect(event.target).toBe(wrapper.proxy);
    expect(event.cancelable).toBe(true);
    expect(event.data.args).toStrictEqual(args);
    expect(getResult()).toBe(result);
  });

  it("returns a sandboxed proxy by default", () => {
    const wrapper = new ProxyWrapper();
    const result = Reflect.construct(wrapper.proxy, []);

    expect(isProxy(result)).toBe(true);
    expect(manager.create).not.toHaveBeenCalled();
  });

  it("returns a managed proxy when a proxy manager is present", () => {
    const wrapper = new ProxyWrapper();

    wrapper.setManager(manager);
    const result = Reflect.construct(wrapper.proxy, []);

    expect(isProxy(result)).toBe(true);
    expect(manager.create).toHaveBeenCalledTimes(1);
  });

  it("constructs an instance using the target constructor", () => {
    class MyClass {}
    const wrapper = new ProxyWrapper(MyClass);
    const result = Reflect.construct(wrapper.proxy, []);

    expect(result).toBeInstanceOf(MyClass);
  });

  it("allows event listeners to override the returned instance", () => {
    const wrapper = new ProxyWrapper();
    const expectedResult = {};

    wrapper.events.on("proxy.construct", (event) => {
      event.preventDefault();
      return expectedResult;
    });

    const result = Reflect.construct(wrapper.proxy, []);

    expect(result).toBe(expectedResult);
  });

  it("throws a TypeError if the overridden result is not an object", () => {
    const wrapper = new ProxyWrapper();

    wrapper.setManager(manager);

    wrapper.events.on("proxy.construct", (event) => {
      event.preventDefault();
      return "invalid" as unknown as object;
    });

    expect(() => Reflect.construct(wrapper.proxy, [])).toThrow(TypeError);
  });

  it("propagates the original constructor error", () => {
    class ExplodingClass {
      constructor() {
        throw new Error("boom");
      }
    }
    const wrapper = new ProxyWrapper(ExplodingClass);

    expect(() => Reflect.construct(wrapper.proxy, [])).toThrow("boom");
  });

  it("forwards newTarget to Reflect.construct", () => {
    let seenNewTarget: unknown;
    class Base {
      constructor() {
        seenNewTarget = new.target;
      }
    }
    class Derived extends Base {}

    const wrapper = new ProxyWrapper(Base);
    const result = Reflect.construct(
      wrapper.proxy,
      [],
      Derived as unknown as nx.FunctionLike,
    );

    expect(result).toBeInstanceOf(Derived);
    expect(seenNewTarget).toBe(Derived);
  });
});

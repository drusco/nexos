declare global {
  namespace nx {
    /** Fired when a property is read from the proxy. */
    interface ProxyGetEvent extends Event<Proxy> {
      readonly returnValue: unknown;
      readonly data: {
        /** Target object. */
        readonly target: object;
        /** Property key being accessed. */
        readonly property: ObjectKey;
        /** The `this` value for getters (the proxy or an inheriting object). */
        readonly receiver: unknown;
        /** Retrieved value. */
        readonly result: Promise<FunctionLike<[], unknown>>;
      };
    }
  }
}

export {};

declare global {
  namespace nx {
    /** Fired when a property is set on the proxy. */
    interface ProxySetEvent extends Event<Proxy> {
      readonly returnValue: unknown;
      readonly data: {
        /** Target object. */
        readonly target: object;
        /** Property key being set. */
        readonly property: ObjectKey;
        /** New value being assigned. */
        readonly value: unknown;
        /** The `this` value for setters (the proxy or an inheriting object). */
        readonly receiver: unknown;
        /** Whether the set succeeded. */
        readonly result: Promise<FunctionLike<[], boolean>>;
      };
    }
  }
}

export {};

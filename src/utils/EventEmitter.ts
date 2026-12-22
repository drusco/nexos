/**
 * A minimal, synchronous event emitter.
 *
 * @remarks
 * `EventEmitter` is a purpose-built event manager designed for performance-critical
 * environments such as JavaScript Proxy traps. It executes listeners synchronously
 * and supports event cancellation (`defaultPrevented`) and return value capture (`returnValue`).
 *
 * The default {@link emit} path is synchronous and does **not** await listeners,
 * so a listener that returns a `Promise` will have its resolved value ignored.
 * Use {@link emitAsync} when listeners need to perform asynchronous work and still
 * contribute to the event's `returnValue`.
 *
 * Errors thrown by listeners will crash the app unless an `'error'` handler is attached.
 *
 */
class EventEmitter<
  Events extends nx.EventMap = nx.EventMap,
> implements nx.EventEmitter<Events> {
  private listeners = new Map<string, Set<nx.FunctionLike>>();

  /**
   * Registers a listener for the specified event.
   *
   * @remarks
   * The listener will be called every time the event is emitted.
   * Multiple listeners can be registered for the same event, and they
   * will be executed in the order in which they were added.
   *
   * @param event - The event name to listen for.
   * @param listener - The function to call when the event is emitted.
   * @returns The current instance for chaining.
   *
   */
  on<Name extends keyof Events>(
    event: Name,
    listener: (...args: Parameters<Events[Name]>) => ReturnType<Events[Name]>,
  ): this {
    if (!this.listeners.has(event as string)) {
      this.listeners.set(event as string, new Set());
    }
    this.listeners.get(event as string)!.add(listener as nx.FunctionLike);
    return this;
  }

  /**
   * Unregisters a listener from the specified event.
   *
   * @remarks
   * If the listener is not registered for the given event, this method does nothing.
   * Only the exact function reference passed to `on()` can be removed.
   *
   * Removing a listener helps avoid memory leaks and unnecessary processing.
   *
   * @param event - The event name to stop listening to.
   * @param listener - The function to remove from the event's listener list.
   * @returns The current instance for chaining.
   *
   */
  off<Name extends keyof Events>(
    event: Name,
    listener: (...args: Parameters<Events[Name]>) => ReturnType<Events[Name]>,
  ): this {
    this.listeners.get(event as string)?.delete(listener as nx.FunctionLike);
    return this;
  }

  /**
   * Emits an event and synchronously triggers all associated listeners.
   *
   * @remarks
   * Listeners are executed immediately. If a listener throws,
   * the error is re-emitted via the `'error'` event.
   *
   * If `data` is an `Error` and the event name is not `'error'`,
   * it will be forwarded to the `'error'` listeners.
   *
   * @param event - The name of the event to emit.
   * @param data - A {@link Event} or an `Error`.
   * @returns `true` if any listeners were triggered; `false` otherwise.
   */
  emit<Name extends keyof Events>(
    event: Name,
    data: Parameters<Events[Name]>[0],
  ): boolean {
    return this.emitInternal(event as string, data as nx.Event | Error);
  }

  /**
   * Emits an event and asynchronously triggers all associated listeners.
   *
   * @remarks
   * Unlike {@link emit}, this method awaits each listener in registration order.
   * `async` listeners can therefore perform asynchronous work (e.g. network
   * requests) and still contribute to the event's `returnValue` after calling
   * `preventDefault()`: the resolved value is captured instead of the raw `Promise`.
   *
   * Error semantics mirror {@link emit}: if a listener throws, the error is
   * re-emitted via the `'error'` event before being re-thrown.
   *
   * @param event - The name of the event to emit.
   * @param data - A {@link Event} or an `Error`.
   * @returns A promise resolving to `true` if any listeners were triggered; `false` otherwise.
   */
  async emitAsync<Name extends keyof Events>(
    event: Name,
    data: Parameters<Events[Name]>[0],
  ): Promise<boolean> {
    return this.emitInternalAsync(event as string, data as nx.Event | Error);
  }

  /**
   * Invokes the registered listeners for the given event payload, applying
   * the emitter's error and return value semantics.
   */
  private emitInternal(event: string, data: nx.Event | Error): boolean {
    const listeners = this.listeners.get(event);
    const hasListeners = !!listeners?.size;
    const isError = data instanceof Error;
    const errorListeners = this.listeners.get("error");

    // Re-emit errors if the eventName is not "error"
    if (isError && event !== "error") {
      if (errorListeners?.size) {
        this.emitInternal("error", data);
      }
    }

    if (!hasListeners) return false;

    try {
      for (const listener of listeners) {
        const returnValue = listener.call(this, data);

        if (isError) continue;

        // Ignore non-defaultPrevented events
        if (data.defaultPrevented === false) continue;
        // Ignore when event.returnValue is set manually
        // Listeners can check when 'returnValue' is set and thus transform or leave as is
        data.returnValue = returnValue;
      }
    } catch (error) {
      if (errorListeners?.size) {
        this.emitInternal("error", error as Error);
      }
      throw error;
    }

    return hasListeners;
  }

  /**
   * Invokes the registered listeners for the given event payload asynchronously,
   * applying the emitter's error and return value semantics.
   */
  private async emitInternalAsync(
    event: string,
    data: nx.Event | Error,
  ): Promise<boolean> {
    const listeners = this.listeners.get(event);
    const hasListeners = !!listeners?.size;
    const isError = data instanceof Error;
    const errorListeners = this.listeners.get("error");

    // Re-emit errors if the eventName is not "error"
    if (isError && event !== "error") {
      if (errorListeners?.size) {
        await this.emitInternalAsync("error", data);
      }
    }

    if (!hasListeners) return false;

    try {
      for (const listener of listeners) {
        const returnValue = await listener.call(this, data);

        if (isError) continue;

        // Ignore non-defaultPrevented events
        if (data.defaultPrevented === false) continue;
        // Ignore when event.returnValue is set manually
        // Listeners can check when 'returnValue' is set and thus transform or leave as is
        data.returnValue = returnValue;
      }
    } catch (error) {
      if (errorListeners?.size) {
        await this.emitInternalAsync("error", error as Error);
      }
      throw error;
    }

    return hasListeners;
  }
}

export default EventEmitter;

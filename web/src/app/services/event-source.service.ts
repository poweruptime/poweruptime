import {Observable, Subscriber} from 'rxjs';

import {EventSource, EventSourceInit} from 'eventsource';

/**
 * Method for establishing connection and subscribing to events from SSE
 * @param url - SSE server api path
 * @param options - configuration object for SSE
 * @param eventNames - all event names except error (listens by default) you want to listen to
 * @param onOpen - called for every connection, also if it connects again
 * @param onError - called whenever a connection ends or can not be made, also if it tries again
 */
export function connectToEventSource(
  url: string,
  options: EventSourceInit,
  eventNames: string[] = [],
  onOpen?: () => void,
  onError?: () => void,
): Observable<MessageEvent> {
  return new Observable((subscriber: Subscriber<MessageEvent>) => {
    const eventSource = new EventSource(url, options);
    eventSource.onopen = () => onOpen?.();
    eventSource.onerror = (error) => {
      onError?.();
      // Recoverable errors reconnect inside EventSource. Only terminate when it gives up.
      if (eventSource.readyState === EventSource.CLOSED) subscriber.error(error);
    };

    eventNames.forEach((event: string) => {
      eventSource.addEventListener(event, (data) => subscriber.next(data));
    });

    subscriber.add(() => eventSource.close());
  });
}

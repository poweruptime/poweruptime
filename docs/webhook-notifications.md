# Webhook notifications

A notification method of the type **Webhook** sends a `POST` request to your address whenever a monitor goes down,
recovers, is still down or has a maintenance.

## Request

```json
{
  "checkResult": {
    "id": "4f90d13a42",
    "message": null,
    "pingMs": 420,
    "startedAt": "2027-01-02T10:15:29.800Z",
    "status": "DOWN",
    "title": "503 - Service Unavailable",
    "url": "https://status.example.com/m/UoKSMt62oFcX/c/4f90d13a42/logs"
  },
  "id": "V1StGXR8_Z5jdHi6B-myT",
  "monitor": {
    "id": "UoKSMt62oFcX",
    "name": "Shop",
    "type": "HTTP"
  },
  "sentAt": "2027-01-02T10:15:30.123Z",
  "status": "DOWN",
  "text": "Ping: 420ms\nCheck started at: ...",
  "title": "🔴 DOWN: Shop - 503 - Service Unavailable",
  "version": 1
}
```

| Field                | Meaning                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `version`            | Changes only if existing fields change. New fields can be added at any time.                    |
| `id`                 | Identifies the notification. Use it to ignore one that you have already handled.                |
| `status`             | `UP`, `DOWN` or `MAINTENANCE`. Use this one to decide what to do.                               |
| `title`, `text`      | The message of the notification method, which you can edit in its settings.                     |
| `monitor.type`       | `DNS`, `HTTP`, `PING`, `PUSH` or `SSL_CERTIFICATE`                                              |
| `checkResult.status` | What the check measured. During a maintenance it can be `DOWN` while `status` is `MAINTENANCE`. |
| `checkResult.pingMs` | In milliseconds. Like `title`, `message` and `startedAt`, it can be `null`.                     |

Answer with a status from 200 to 299 within 4 seconds. Everything else, including a redirect, counts as an error and is
shown at the notification. Only the status counts, the body of your answer is not read. The request is not repeated, and
cookies are not kept.

Use an `https://` address if the request leaves your own network. With `http://`, everybody on the way can read the
notification and your headers, including a token in them.

## Check the signature

If you set a secret, every request has a signature. It is the HMAC-SHA256 of the timestamp, a dot and the unchanged
body, as hexadecimal text.

```
X-Poweruptime-Timestamp: 1798884930
X-Poweruptime-Signature: sha256=<64 hexadecimal digits>
```

Reject requests with an old timestamp, so that nobody can send a recorded one again.

```js
import {createHmac, timingSafeEqual} from 'node:crypto';

function isFromPoweruptime(headers, rawBody, secret) {
  const timestamp = headers['x-poweruptime-timestamp'];
  const received = Buffer.from(headers['x-poweruptime-signature'] ?? '');
  const expected = Buffer.from(
    'sha256=' + createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex'),
  );

  return (
    Math.abs(Date.now() / 1000 - Number(timestamp)) < 300 &&
    received.length === expected.length &&
    timingSafeEqual(received, expected)
  );
}
```

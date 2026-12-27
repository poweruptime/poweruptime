---
'poweruptime': patch
---

Keep the RabbitMQ node name stable when Docker Compose recreates the broker.

Before upgrading, run `docker exec poweruptime-rabbitmq hostname` and set `RABBIT_NODE_HOSTNAME` in `.env` to the result to keep existing queues and messages available. New installations default to `poweruptime-rabbitmq`.

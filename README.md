
## Description

Home Hub

## Project setup


## Compile and run the project

## События Home Assistant через MQTT

Запустите локальный Mosquitto из корня проекта:

```sh
docker compose -f example/docker-compose.yaml up -d mosquitto
```

Home Hub подключается к `mqtt://127.0.0.1:1883` при запуске. Для другого адреса задайте `MQTT_URL` в `.env.local`. В примере порт брокера опубликован на loopback-интерфейсе, подписка доступна без пароля.

При работающем Home Hub откройте подписку и измените состояние устройства в Home Assistant:

```sh
docker compose -f example/docker-compose.yaml exec mosquitto mosquitto_sub -t 'homehub/state/#' -v
```

Например, включение света публикует в `homehub/state/light/living_room` сообщение:

```json
{"entity_id":"light.living_room","previous":"off","state":"on","time_fired":"2026-12-19T12:00:00Z"}
```

Публикуются переходы значения состояния, включая появление и удаление сущности (отсутствующее значение передаётся как `null`). Изменения одних только атрибутов пропускаются. Доставка использует QoS 0 без сохранения последнего сообщения. При отключении брокера правила и запись состояний в MongoDB продолжают работать. Клиент переподключается автоматически, пропущенные события не воспроизводятся.

# Home Hub

Home Hub отслеживает состояния устройств в Home Assistant и выполняет правила автоматизации. Через REST API можно посмотреть устройства, настроить правила и проверить журнал их выполнения.

**Основной стек:** Node.js, TypeScript, NestJS, Swagger UI, MongoDB с Mongoose и MQTT-брокер Eclipse Mosquitto.

## Как взаимодействуют компоненты

```mermaid
flowchart LR
    Client["Клиент / Swagger UI"] -->|"HTTP Basic Auth"| Hub["Home Hub (NestJS)"]
    HA["Home Assistant"] -->|"События устройств по WebSocket"| Hub
    Hub -->|"Чтение состояний по REST, команды по WebSocket"| HA
    Hub <-->|"Правила, состояния и журнал"| DB[(MongoDB)]
    Hub -->|"Изменения состояний: homehub/state/#"| MQTT["Mosquitto"]
    MQTT -->|"MQTT"| Subscriber["Подписчик"]
```

Когда состояние устройства меняется, Home Hub проверяет активные правила. При совпадении он выполняет действие через Home Assistant и записывает результат в MongoDB. Изменение состояния также публикуется в MQTT.

## Локальный запуск

Понадобятся Node.js 24, npm и Docker с Compose. Команды выполняйте из корня проекта.

1. Запустите Home Assistant, MongoDB и Mosquitto:

   ```bash
   docker compose -f example/docker-compose.yaml up -d
   ```

2. Откройте [Home Assistant](http://127.0.0.1:8123). При первом запуске создайте пользователя, затем в разделе безопасности его профиля выпустите долгоживущий токен (Long-Lived Access Token).

3. В файле `.env.local` в корне проекта задайте логин и пароль для Home Hub и вставьте токен Home Assistant. Для локального Compose адреса сервисов уже заданы в приложении по умолчанию.

   ```dotenv
   ADMIN_USERNAME=
   ADMIN_PASSWORD=
   HOME_ASSISTANT_TOKEN=<токен-из-Home-Assistant>
   ```

4. Установите зависимости, соберите приложение и запустите API:

   ```bash
   npm ci
   npm run build
   node --env-file=.env.local dist/main.js
   ```

5. Откройте [Swagger UI](http://127.0.0.1:3000/docs), войдите с `ADMIN_USERNAME` и `ADMIN_PASSWORD` и выполните `GET /devices`. Ответ со списком сущностей подтвердит подключение к Home Assistant.

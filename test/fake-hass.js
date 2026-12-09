// Kleines Home Assistant zum Testen: ein paar Entitäten, callWS/callService ohne Server.
const jetzt = new Date().toISOString();
const zustand = (entity_id, state, attributes = {}) => ({
  entity_id,
  state,
  attributes,
  last_changed: jetzt,
  last_updated: jetzt,
  context: { id: "x" },
});

export function fakeHass() {
  const states = Object.fromEntries(
    [
      zustand("light.desk", "on", {
        friendly_name: "Desk",
        brightness: 200,
        supported_color_modes: ["brightness"],
        color_mode: "brightness",
      }),
      zustand("light.floor", "off", { friendly_name: "Floor lamp" }),
      zustand("switch.fan", "off", { friendly_name: "Fan" }),
      zustand("sensor.temperature", "21.5", {
        friendly_name: "Temperature",
        unit_of_measurement: "°C",
        device_class: "temperature",
        state_class: "measurement",
      }),
      zustand("sensor.humidity", "48", {
        friendly_name: "Humidity",
        unit_of_measurement: "%",
        device_class: "humidity",
        state_class: "measurement",
      }),
      zustand("sensor.co2", "820", { friendly_name: "CO2", unit_of_measurement: "ppm", device_class: "carbon_dioxide" }),
      zustand("sensor.pm25", "4", { friendly_name: "PM2.5", unit_of_measurement: "µg/m³", device_class: "pm25" }),
      zustand("binary_sensor.door", "off", { friendly_name: "Door", device_class: "door" }),
      zustand("cover.blind", "open", { friendly_name: "Blind", current_position: 100, supported_features: 15 }),
      zustand("climate.living", "heat", {
        friendly_name: "Heating",
        current_temperature: 20,
        temperature: 21,
        hvac_modes: ["off", "heat"],
        min_temp: 7,
        max_temp: 30,
      }),
      zustand("media_player.speaker", "playing", {
        friendly_name: "Speaker",
        media_title: "Song",
        media_artist: "Artist",
        volume_level: 0.3,
        supported_features: 0,
      }),
      zustand("weather.home", "sunny", { friendly_name: "Home", temperature: 12, temperature_unit: "°C", humidity: 60 }),
      zustand("person.alex", "home", { friendly_name: "Alex" }),
      zustand("todo.shopping_list", "2", { friendly_name: "Shopping list", supported_features: 15 }),
      zustand("calendar.home", "off", { friendly_name: "Home" }),
      zustand("scene.bright", "unknown", { friendly_name: "Bright" }),
      zustand("input_boolean.alarm", "on", { friendly_name: "Alarm" }),
      zustand("sensor.news", "2", {
        friendly_name: "News",
        items: [
          { title: "First headline", link: "https://example.com/1", published: jetzt },
          { title: "Second headline", link: "https://example.com/2", published: jetzt },
        ],
      }),
      zustand("sun.sun", "above_horizon", { friendly_name: "Sun", elevation: 30, azimuth: 180, next_rising: jetzt, next_setting: jetzt }),
    ].map((s) => [s.entity_id, s]),
  );
  const aufrufe = [];
  const hass = {
    states,
    entities: {},
    devices: {},
    areas: {},
    user: { id: "u1", name: "Alex", is_admin: true },
    language: "en",
    locale: { language: "en", number_format: "language", time_format: "language" },
    config: { unit_system: { temperature: "°C" }, time_zone: "UTC", location_name: "Home", latitude: 50, longitude: 8 },
    themes: { darkMode: false, themes: {} },
    selectedTheme: null,
    panels: {},
    services: {},
    aufrufe,
    localize: (k) => k,
    formatEntityState: (s) => s?.state ?? "",
    formatEntityAttributeValue: (s, a) => String(s?.attributes?.[a] ?? ""),
    callService: async (...a) => {
      aufrufe.push(["service", ...a]);
      return {};
    },
    callApi: async (...a) => {
      aufrufe.push(["api", ...a]);
      return [];
    },
    callWS: async (m) => {
      aufrufe.push(["ws", m.type]);
      if (m.type === "assist_pipeline/pipeline/get")
        return { id: "p", name: "Assist", conversation_engine: "conversation.home_assistant", language: "en" };
      if (m.type === "assist_pipeline/pipeline/list") return { pipelines: [], preferred_pipeline: null };
      if (m.type.startsWith("better_assist/")) {
        const e = new Error("Unknown command.");
        e.code = "unknown_command";
        throw e;
      }
      if (m.type === "history/history_during_period") return {};
      if (m.type === "recorder/statistics_during_period") return {};
      if (m.type === "todo/item/list") return { items: [] };
      return {};
    },
    connection: {
      subscribeMessage: async () => () => {},
      subscribeEvents: async () => () => {},
      sendMessagePromise: async () => ({}),
    },
  };
  return hass;
}

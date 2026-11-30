const originalEnv = process.env;
const originalFetch = global.fetch;

function loadClient(environment, apiUrl) {
  process.env = { ...originalEnv, NODE_ENV: environment };
  delete process.env.REACT_APP_API_URL;
  if (apiUrl !== undefined) process.env.REACT_APP_API_URL = apiUrl;
  let getAllCards;
  jest.isolateModules(() => {
    ({ getAllCards } = require("./MainApi"));
  });
  return getAllCards;
}

function response(contentType = "application/json; charset=utf-8", body = []) {
  return {
    ok: true,
    headers: { get: jest.fn(() => contentType) },
    json: jest.fn().mockResolvedValue(body),
  };
}

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue(response());
});

afterEach(() => {
  process.env = originalEnv;
  global.fetch = originalFetch;
});

test("production uses a same-origin URL even with a legacy API override", async () => {
  const getAllCards = loadClient("production", "https://rowan-alley-api.vercel.app");
  const signal = new AbortController().signal;
  await expect(getAllCards(signal)).resolves.toEqual([]);
  expect(global.fetch).toHaveBeenCalledWith("/api/cards", {
    signal,
    redirect: "error",
    headers: { Accept: "application/json" },
  });
});

test.each([
  [undefined, window.location.protocol + "//" + window.location.hostname + ":3001/cards"],
  ["http://127.0.0.1:3001///", "http://127.0.0.1:3001/cards"],
])("development supports the local backend with override %s", async (override, url) => {
  await loadClient("development", override)();
  expect(global.fetch).toHaveBeenCalledWith(url, expect.any(Object));
});

test.each([500, 502, 503, 504])("rejects HTTP %s without parsing it as a catalogue", async (status) => {
  const failure = { ...response(), ok: false, status };
  global.fetch.mockResolvedValue(failure);
  await expect(loadClient("production")()).rejects.toThrow("Не удалось загрузить карточки");
  expect(failure.json).not.toHaveBeenCalled();
});

test("rejects HTML without parsing it as JSON", async () => {
  const html = response("text/html; charset=utf-8");
  global.fetch.mockResolvedValue(html);
  await expect(loadClient("production")()).rejects.toThrow("Некорректный ответ API");
  expect(html.json).not.toHaveBeenCalled();
});

test("rejects malformed JSON", async () => {
  const broken = response();
  broken.json.mockRejectedValue(new SyntaxError("Invalid JSON"));
  global.fetch.mockResolvedValue(broken);
  await expect(loadClient("production")()).rejects.toThrow(SyntaxError);
});

test("rejects JSON that is not a list", async () => {
  global.fetch.mockResolvedValue(response("application/json", { status: "ok" }));
  await expect(loadClient("production")()).rejects.toThrow("Некорректный ответ API");
});

test("propagates a network failure", async () => {
  global.fetch.mockRejectedValue(new TypeError("Failed to fetch"));
  await expect(loadClient("production")()).rejects.toThrow("Failed to fetch");
});

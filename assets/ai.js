(function () {
  "use strict";

  const settingsKey = "yantu.ai.v2";
  const legacyKey = "yantu.ai.v1";
  const credentialKey = provider => "yantu.ai-credential.v1." + provider;
  const validKey = value => typeof value === "string" && /^[\x21-\x7e]{1,500}$/.test(value);
  const presets = {
    gpt: {
      label: "GPT", account: "OpenAI 平台", model: "gpt-6.1-terra",
      endpoint: "https://api.openai.com/v1/chat/completions", tokenLimit: "max_completion_tokens",
      options: { reasoning_effort: "none", store: false }, json: true
    },
    deepseek: {
      label: "DeepSeek", account: "DeepSeek 开放平台", model: "deepseek-flash",
      endpoint: "https://api.deepseek.com/chat/completions", tokenLimit: "max_tokens",
      options: { thinking: { type: "disabled" } }, json: true
    },
    doubao: {
      label: "豆包", account: "火山方舟", model: "doubao-seed-2-0-lite-260428",
      endpoint: "https://ark.cn-beijing.volces.com/api/v3/chat/completions", tokenLimit: "max_tokens",
      options: { thinking: { type: "disabled" } }
    },
    qwen: {
      label: "千问", account: "阿里云百炼（北京）", model: "qwen-flash",
      endpoint: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", tokenLimit: "max_tokens",
      options: { enable_thinking: false }, json: true
    }
  };

  function endpointUrl(value) {
    const invalid = "请输入有效的 HTTPS API 地址，或本机的 HTTP 地址。";
    let url;
    try { url = new URL(value); }
    catch { throw new Error(invalid); }
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(local && url.protocol === "http:")) || url.username || url.password || url.search || url.hash) {
      throw new Error(invalid);
    }
    const path = url.pathname.replace(/\/+$/, "");
    return url.origin + (path.endsWith("/chat/completions") ? path : path + "/chat/completions");
  }

  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  }

  function read() {
    const old = readJson(legacyKey);
    const legacy = typeof old?.endpoint === "string" && old.endpoint && typeof old.model === "string" && old.model
      ? { endpoint: old.endpoint, model: old.model } : null;
    const saved = readJson(settingsKey);
    const initial = { provider: "gpt", endpoint: "", model: "", key: "", remember: false, legacy };
    if (typeof saved?.provider === "string" && Object.hasOwn(presets, saved.provider)) {
      const settings = { ...initial, provider: saved.provider, endpoint: typeof saved.endpoint === "string" ? saved.endpoint : "",
        model: typeof saved.model === "string" ? saved.model : "" };
      const key = rememberedKey(settings);
      return { ...settings, key, remember: Boolean(key) };
    }
    if (legacy) {
      try {
        const endpoint = endpointUrl(legacy.endpoint);
        const match = Object.keys(presets).find(provider => presets[provider].endpoint === endpoint);
        if (match) return { ...initial, provider: match, model: legacy.model === presets[match].model ? "" : legacy.model, legacy: null };
      } catch {}
    }
    return initial;
  }

  function rememberedKey(settings) {
    try {
      const { provider, endpoint } = connection(settings);
      const stored = readJson(credentialKey(provider));
      return stored?.endpoint === endpoint && validKey(stored.key) ? stored.key : "";
    } catch {
      return "";
    }
  }

  function write(settings) {
    const { provider, endpoint, model, key, remember } = settings;
    const target = connection(settings).endpoint;
    localStorage.setItem(settingsKey, JSON.stringify({ provider, endpoint, model }));
    if (key && remember) localStorage.setItem(credentialKey(provider), JSON.stringify({ endpoint: target, key }));
    else if (rememberedKey(settings)) forgetKey(provider);
  }

  function forgetKey(provider) {
    localStorage.removeItem(credentialKey(provider));
  }

  function clearStorage() {
    for (const provider of Object.keys(presets)) forgetKey(provider);
    localStorage.removeItem(settingsKey);
    localStorage.removeItem(legacyKey);
  }

  function connection({ provider, endpoint, model, key }) {
    if (!Object.hasOwn(presets, provider)) throw new Error("请选择大模型。");
    const preset = presets[provider];
    return {
      provider, label: preset.label, key,
      endpoint: endpoint ? endpointUrl(endpoint) : preset.endpoint,
      model: model || preset.model
    };
  }

  function fromForm(values, current) {
    const field = name => String(values.get(name) || "").trim();
    const settings = { provider: field("provider"), endpoint: field("endpoint"), model: field("model"),
      key: field("key"), remember: values.has("remember-key") };
    if (settings.key && !validKey(settings.key)) {
      throw new Error("请粘贴服务商提供的完整 API Key，检查是否有多余空格。");
    }
    const configured = connection(settings);
    if (!settings.key && settings.provider === current.provider && current.key && configured.endpoint === connection(current).endpoint) {
      settings.key = current.key;
    }
    if (!settings.key) settings.key = rememberedKey(settings);
    settings.remember = Boolean(settings.key && settings.remember);
    return settings;
  }

  const responseErrors = {
    400: "请求参数无效，请检查高级设置中的模型 ID 或 API 地址。",
    401: "API Key 无效或已过期，请检查对应平台的密钥。",
    403: "当前 API Key 没有模型调用权限，请在对应平台检查模型是否已开通。",
    404: "找不到模型或接口，请检查模型是否已开通，以及高级设置中的模型 ID 和地址。",
    429: "当前请求超过限额，请检查服务商账户额度或稍后重试。"
  };

  async function complete(config, messages, { test = false } = {}) {
    const { endpoint, model, key, provider } = config;
    if (!key) throw new Error("请先输入 API Key。");
    const preset = presets[provider];
    const body = { model, messages };
    if (endpoint === preset.endpoint && model === preset.model) {
      Object.assign(body, preset.options, { [preset.tokenLimit]: test ? 64 : 3000 });
      if (!test && preset.json) body.response_format = { type: "json_object" };
    }
    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        credentials: "omit",
        redirect: "error",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(test ? 25000 : 60000),
        body: JSON.stringify(body)
      });
    } catch (error) {
      if (error.name === "TimeoutError") throw new Error("模型请求超时，请重试。");
      throw new Error("无法连接模型。请检查网络、服务地区可用性和接口的浏览器跨域权限。");
    }
    if (!response.ok) throw new Error(responseErrors[response.status] || "模型服务响应 HTTP " + response.status + "，请稍后重试。");
    let payload;
    try { payload = await response.json(); }
    catch { throw new Error("接口未返回有效的 JSON，请检查 API 地址。"); }
    const choice = payload?.choices?.[0];
    if (choice?.finish_reason === "length") throw new Error("模型输出达到长度限制，请减少素材后重试。");
    if (typeof choice?.message?.content !== "string" || !choice.message.content.trim()) {
      throw new Error("模型服务没有返回有效文本。");
    }
    return choice.message.content;
  }

  window.YantuAI = { presets, read, write, rememberedKey, forgetKey, clearStorage, connection, fromForm, complete };
})();

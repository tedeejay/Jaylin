(async () => {
  const get = async (u, bust) => (await fetch(u + (bust ? "?t=" + Date.now() : ""), bust ? { cache: "reload" } : {})).text();
  const load = async (bust) => {
    const p = await Promise.all(["app-1.js", "app-2.js"].map((u) => get(u, bust)));
    const hd = p.map((t) => t.slice(0, t.indexOf("*/") + 2));
    return hd[0] === hd[1] && hd[0].startsWith("/*v") ? p.map((t) => t.slice(hd[0].length)).join("") : null;
  };
  let src = (await load(false)) || (await load(true));
  if (!src) throw new Error("app-1.js and app-2.js are from different versions: upload both");
  const abs = (f) => JSON.stringify(new URL(f, location.href).href);
  src = src.split('"./config.js"').join(abs("config.js")).split('"./tod.js"').join(abs("tod.js"));
  await import(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
})().catch((e) => console.error("Us failed to start:", e));

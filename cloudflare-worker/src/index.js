import PostalMime from "postal-mime";

// Helper function to sign address using Web Crypto API HMAC-SHA256
async function signAddress(address, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: { name: "SHA-256" } },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(address)
  );
  // Convert to Base64URL
  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

// Helper to verify signed address
async function verifyAddress(address, signature, secret) {
  const expected = await signAddress(address, secret);
  return expected === signature;
}

export default {
  // HTTP Fetch Handler to serve APIs
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const method = request.method;

    // Set CORS headers for all API preflights & requests
    // NOTE: In production, replace "*" with your specific frontend domain for better security
    const allowedOrigin = env.CORS_ORIGIN || "*";
    const corsHeaders = {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };

    if (method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Default configuration from environment variables
    const domains = (env.DOMAINS || "example.com").split(",").map(d => d.trim());
    const jwtSecret = env.JWT_SECRET;
    if (!jwtSecret || jwtSecret === "CHANGE_ME") {
      console.error("JWT_SECRET is not configured! Set it via: wrangler secret put JWT_SECRET");
    }

    // Route: GET /api/domain - List domains
    if (url.pathname === "/api/domain" && method === "GET") {
      return new Response(JSON.stringify(domains), {
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Route: GET /api/settings - List settings
    if (url.pathname === "/api/settings" && method === "GET") {
      return new Response(
        JSON.stringify({
          max_mails: parseInt(env.MAX_MAILS || "100"),
          domains: domains,
        }),
        { headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Route: POST /api/new_address - Generate a cute temp address
    if (url.pathname === "/api/new_address" && method === "POST") {
      try {
        const body = (await request.json().catch(() => ({}))) || {};
        let name = body.name ? body.name.trim().toLowerCase() : "";
        let domain = body.domain ? body.domain.trim() : domains[0];

        // Ensure domain is allowed
        if (!domains.includes(domain)) {
          domain = domains[0];
        }

        // Generate dynamic cute username prefix if not provided
        if (!name) {
          const words = ["sweet", "candy", "coco", "mint", "peach", "berry", "sugar", "cookie", "honey"];
          const randomWord = words[Math.floor(Math.random() * words.length)];
          const randomNum = Math.floor(1000 + Math.random() * 9000);
          name = `${randomWord}${randomNum}`;
        } else {
          // Validate name prefix format
          name = name.replace(/[^a-z0-9._-]/g, "");
          if (name.length < 3 || name.length > 30) {
            return new Response(
              JSON.stringify({ error: "邮箱名长度必须在 3 ~ 30 字符之间 🍭" }),
              { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
            );
          }
        }

        const address = `${name}@${domain}`;

        // Generate signed token (use | as delimiter to avoid conflicts with dots in email addresses)
        const signature = await signAddress(address, jwtSecret);
        const signedJWT = `${address}|${signature}`;

        // Optional: Save to D1 database "address" metadata table if DB is bound
        if (env.DB) {
          await env.DB.prepare(
            "INSERT INTO address (name, created_at, updated_at) VALUES (?, datetime('now'), datetime('now')) ON CONFLICT(name) DO UPDATE SET updated_at=datetime('now')"
          )
            .bind(address)
            .run();
        }

        return new Response(
          JSON.stringify({
            jwt: signedJWT,
            address: address,
            address_id: Math.floor(Math.random() * 99999) + 1,
          }),
          { headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({ error: "生成邮箱地址失败：" + err.message }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    // Route: GET /api/mails - Get mails for token holder
    if (url.pathname === "/api/mails" && method === "GET") {
      try {
        const authHeader = request.headers.get("Authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
          return new Response(JSON.stringify({ error: "请提供 Bearer 凭证 🥛" }), {
            status: 401,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          });
        }

        const signedToken = authHeader.substring(7).trim();
        const delimiterIndex = signedToken.indexOf("|");
        if (delimiterIndex === -1) {
          return new Response(JSON.stringify({ error: "不合法的密钥格式 🍼" }), {
            status: 401,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          });
        }

        const address = signedToken.substring(0, delimiterIndex);
        const signature = signedToken.substring(delimiterIndex + 1);
        const isValid = await verifyAddress(address, signature, jwtSecret);
        if (!isValid) {
          return new Response(JSON.stringify({ error: "密钥校验失败，时光凭证已失效 🧸" }), {
            status: 401,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          });
        }

        const limit = parseInt(url.searchParams.get("limit") || "25");
        const offset = parseInt(url.searchParams.get("offset") || "0");

        let mails = [];
        if (env.DB) {
          const { results } = await env.DB.prepare(
            "SELECT id, source, address, subject, message, html, created_at FROM raw_mails WHERE address = ? ORDER BY created_at DESC LIMIT ? OFFSET ?"
          )
            .bind(address, limit, offset)
            .all();
          mails = results || [];
        } else {
          // Mock mail standard if D1 is not yet bound (provides visual fallback in dashboard logs)
          mails = [
            {
              id: 9999,
              source: "Cloudflare Mail Radar <radar@cloudflare.com>",
              address: address,
              subject: "欢迎使用 Cloudflare 糖果临时邮箱系统！📬",
              message: "你的临时邮箱后台已经在 Cloudflare 部署运转！接下来只需要在 Cloudflare 邮箱路由 (Email Routing) 中绑定你的临时域名, 并确保 D1 Data Base 正确连接，即可实时接收外部信件 🍬\n\n祝你使用愉快！",
              html: "<p>你的临时邮箱后台已经在 Cloudflare 部署运转！接下来只需要在 Cloudflare 邮箱路由 (Email Routing) 中绑定你的临时域名, 并确保 D1 Data Base 正确连接，即可实时接收外部信件 🍬</p>",
              created_at: new Date().toISOString(),
            }
          ];
        }

        return new Response(JSON.stringify(mails), {
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: "获取邮件列表发生异常：" + err.message }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    return new Response(JSON.stringify({ error: "糖果盒这里没有你想要的配方 🍮 (404 Not Found)" }), {
      status: 404,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  },

  // Incoming Email Event Handler from Cloudflare Email Routing
  async email(message, env, ctx) {
    const rawEmailStream = message.raw;
    const recipient = message.to.trim().toLowerCase();
    const sender = message.from.trim();

    try {
      // 1. Validate if recipient domain matches configured domains
      const domains = (env.DOMAINS || "example.com").split(",").map(d => d.trim().toLowerCase());
      const hasValidDomain = domains.some(dom => recipient.endsWith("@" + dom));
      if (!hasValidDomain) {
        // Soft fail/ignore unrecognized incoming domains to prevent spam on unrelated routing
        console.warn(`Soft reject: email recipient domain not configured: ${recipient}`);
        return;
      }

      // 2. Parse email utilizing advanced PostalMime
      const parser = new PostalMime();
      const parsed = await parser.parse(rawEmailStream);

      const subject = parsed.subject || "无主题信件";
      const plainText = parsed.text || "";
      const htmlBody = parsed.html || "";
      const msgId = parsed.messageId || "";

      // 3. Insert parsed email into Cloudflare D1 Database
      if (env.DB) {
        await env.DB.prepare(
          "INSERT INTO raw_mails (message_id, source, address, subject, message, html, created_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))"
        )
          .bind(msgId, sender, recipient, subject, plainText, htmlBody)
          .run();
        console.log(`Successfully stored mail from ${sender} to ${recipient}`);
      } else {
        console.error("D1 Database connection (env.DB) is not bound to the worker!");
      }
    } catch (err) {
      console.error(`Failed to process incoming email: ${err.message}`);
    }
  }
};

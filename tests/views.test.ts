import assert from "node:assert/strict";
import test from "node:test";
import { clientIp } from "../lib/auth/rate-limit.ts";
import {
  createViewToken,
  isBot,
  isPrefetch,
  networkPrefix,
  verifyViewToken,
  visitorHashFor,
  VIEW_TOKEN_TTL_MS,
} from "../lib/visitors.ts";

process.env.VIEW_HASH_SALT = "test-view-secret";

const NOW = 1_800_000_000_000;

test("networkPrefix keeps IPv4 and IPv4-mapped IPv6 on the same /24", () => {
  assert.equal(networkPrefix("203.0.113.7"), "203.0.113.0/24");
  assert.equal(networkPrefix("203.0.113.7:443"), "203.0.113.0/24");
  assert.equal(networkPrefix("001.002.003.004"), "1.2.3.0/24");
  assert.equal(networkPrefix("::ffff:203.0.113.7"), "203.0.113.0/24");
  assert.equal(networkPrefix("::ffff:cb00:7107"), "203.0.113.0/24");
});

test("networkPrefix expands compressed IPv6 correctly", () => {
  assert.equal(networkPrefix("2001:db8::1"), "2001:db8:0:0::/64");
  assert.equal(
    networkPrefix("9b22:cdde::7f40:8ad4:3105:2f7f:36f0"),
    "9b22:cdde:0:7f40::/64",
  );
  assert.equal(
    networkPrefix("2001:db8::1:0:0:1"),
    "2001:db8:0:0::/64",
  );
  assert.equal(networkPrefix("[2001:db8::1]:443"), "2001:db8:0:0::/64");
  assert.equal(networkPrefix("fe80::1%eth0"), "fe80:0:0:0::/64");
  assert.equal(networkPrefix("2a02:6b8::1"), "2a02:6b8:0:0::/64");
});

test("networkPrefix keeps one /64 together and rejects garbage", () => {
  assert.equal(
    networkPrefix("2001:db8:0:0:1:2:3:4"),
    networkPrefix("2001:db8::1"),
  );
  assert.equal(
    networkPrefix("2001:db8:0:1::1"),
    "2001:db8:0:1::/64",
  );
  assert.equal(networkPrefix(""), "local");
  assert.equal(networkPrefix("not-an-ip"), "invalid");
  assert.equal(networkPrefix("999.1.1.1"), "invalid");
  assert.equal(networkPrefix("2001:db8:::1"), "invalid");
});

test("tokens are unique per render, even in the same second", () => {
  const first = createViewToken("mila", NOW);
  const second = createViewToken("mila", NOW);

  assert.notEqual(first, second);
  assert.equal(first.split(".").length, 3);
  assert.ok(verifyViewToken("mila", first, NOW));
  assert.ok(verifyViewToken("mila", second, NOW));
});

test("verifyViewToken rejects wrong handles, tampering and expiry", () => {
  const token = createViewToken("mila", NOW);

  assert.equal(verifyViewToken("kai", token, NOW), null);

  const [stamp, nonce, signature] = token.split(".");
  const nonceTampered = `${nonce.slice(0, -1)}${nonce.endsWith("A") ? "B" : "A"}`;
  assert.equal(
    verifyViewToken("mila", `${stamp}.${nonceTampered}.${signature}`, NOW),
    null,
  );
  assert.equal(verifyViewToken("mila", `${stamp}.${nonce}.`, NOW), null);
  assert.equal(verifyViewToken("mila", `${stamp}.${signature}`, NOW), null);
  assert.equal(verifyViewToken("mila", token, NOW + VIEW_TOKEN_TTL_MS + 1), null);
  assert.equal(verifyViewToken("mila", token, NOW - 61_000), null);
});

test("a token id is stable and is not the token itself", () => {
  const token = createViewToken("mila", NOW);
  const first = verifyViewToken("mila", token, NOW);
  const second = verifyViewToken("mila", token, NOW);

  assert.ok(first);
  assert.ok(second);
  assert.equal(first.tokenId, second.tokenId);
  assert.equal(first.tokenId.length, 64);
  assert.notEqual(first.tokenId, token);
});

test("visitorHashFor is stable per client but salted and non-revealing", () => {
  const chrome =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36";
  const chromeNext =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/121 Safari/537.36";
  const firefox =
    "Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0";

  const request = (ua: string) =>
    new Request("https://r1x.lol/mila", {
      headers: { "x-real-ip": "203.0.113.7", "user-agent": ua },
    });

  const a = visitorHashFor(request(chrome));
  const b = visitorHashFor(request(chrome));
  const sameFamily = visitorHashFor(request(chromeNext));
  const otherFamily = visitorHashFor(request(firefox));

  assert.equal(a, b);
  assert.equal(a, sameFamily);
  assert.notEqual(a, otherFamily);
  assert.equal(a.length, 64);
  assert.ok(!a.includes("203.0.113.7"));
  assert.ok(!a.includes("Chrome"));
});

test("isBot rejects crawlers without classifying phone models as bots", () => {
  assert.equal(isBot(undefined), true);
  assert.equal(isBot(""), true);
  assert.equal(isBot("Googlebot/2.1"), true);
  assert.equal(isBot("Mozilla/5.0 (compatible; YandexBot/3.0)"), true);
  assert.equal(isBot("MyBot/1.0"), true);
  assert.equal(isBot("curl/8.0"), true);
  assert.equal(isBot("curl"), true);
  assert.equal(
    isBot(
      "Mozilla/5.0 (Linux; Android 13; CUBOT X19) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36",
    ),
    false,
  );
  assert.equal(
    isBot(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
    ),
    false,
  );
});

test("isPrefetch reads the purpose headers", () => {
  assert.equal(
    isPrefetch(new Request("https://r1x.lol/mila", {
      headers: { "sec-purpose": "prefetch" },
    })),
    true,
  );
  assert.equal(
    isPrefetch(new Request("https://r1x.lol/mila")),
    false,
  );
});

test("clientIp trusts only the configured proxy header", () => {
  const previous = process.env.TRUSTED_IP_HEADER;
  try {
    delete process.env.TRUSTED_IP_HEADER;

    assert.equal(
      clientIp(
        new Headers({
          "x-real-ip": "203.0.113.7",
          "x-forwarded-for": "1.1.1.1, 198.51.100.7",
        }),
      ),
      "203.0.113.7",
    );
    assert.equal(
      clientIp(new Headers({ "x-forwarded-for": "1.1.1.1, 198.51.100.7" })),
      "198.51.100.7",
    );

    process.env.TRUSTED_IP_HEADER = "cf-connecting-ip";
    assert.equal(
      clientIp(
        new Headers({
          "cf-connecting-ip": "198.51.100.9",
          "x-real-ip": "203.0.113.7",
        }),
      ),
      "198.51.100.9",
    );
    assert.equal(
      clientIp(new Headers({ "x-real-ip": "203.0.113.7" })),
      "",
    );
  } finally {
    if (previous === undefined) delete process.env.TRUSTED_IP_HEADER;
    else process.env.TRUSTED_IP_HEADER = previous;
  }
});

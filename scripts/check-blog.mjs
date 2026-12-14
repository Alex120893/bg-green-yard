// Run against a local production server: node scripts/check-blog.mjs [base URL]
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

const base = process.argv[2] ?? "http://127.0.0.1:3100";
const origin = "https://bg-greenyard.com";
const slug = "profesionalno-snegopochistvane-na-zhilishtni-kompleksi-sofia";
const title = "Професионално снегопочистване на жилищни комплекси в София";
const get = async (path) => {
  const response = await fetch(`${base}${path}`);
  assert.equal(response.status, 200, path);
  return response.text();
};
const headingCount = (html) => (html.match(/<h1(?:\s|>)/g) ?? []).length;
const home = await get("/bg");
assert.equal(headingCount(home), 1);
assert.ok(
  home
    .replace(/<br\s*\/?\s*>/g, " ")
    .includes("Зимна поддръжка и снегопочистване"),
);
assert.ok(
  !home.includes(">✓</span>"),
  "Winter checkmarks must not depend on a font glyph",
);
assert.ok(home.indexOf("winter-maintenance-title") > home.indexOf("<h1"));
assert.ok(
  home.indexOf("winter-maintenance-title") < home.indexOf("Защо BG Green Yard"),
);
assert.ok(home.includes("Заявете оферта"));
assert.ok(home.includes('src="/video_2026-11-14_17-19-55.mp4"'));
assert.ok(
  !home.includes('aria-controls="winter-maintenance-video"'),
  "No playback button overlays the winter video",
);
const videoResponse = await fetch(`${base}/video_2026-11-14_17-19-55.mp4`, {
  headers: { Range: "bytes=0-1023" },
});
assert.equal(videoResponse.status, 206, "Video supports range requests");
assert.ok(videoResponse.headers.get("content-type").includes("video/mp4"));
assert.equal((await videoResponse.arrayBuffer()).byteLength, 1024);
assert.ok(
  (await get("/en"))
    .replace(/<br\s*\/?\s*>/g, " ")
    .includes("Winter maintenance and snow removal"),
);

const redirect = await fetch(`${base}/blog`, { redirect: "manual" });
assert.equal(redirect.status, 307);
assert.equal(
  new URL(redirect.headers.get("location"), base).pathname,
  "/bg/blog",
);
const blog = await get("/bg/blog");
assert.equal(headingCount(blog), 1);
const links = [
  ...new Set(
    [...blog.matchAll(/href="(\/bg\/blog\/[^"#?]+)"/g)].map(
      (match) => match[1],
    ),
  ),
];
assert.equal(
  links.length,
  14,
  "All eleven existing articles and three new articles remain linked",
);
assert.equal(
  links[0],
  "/bg/blog/snegopochistvane-i-zimna-poddruzhka-sofia",
  "Newest service articles come first",
);
assert.equal((blog.match(/<article(?:\s|>)/g) ?? []).length, 14);

const expectedImages = {
  "grizha-za-trevata-prez-lyatoto":
    "/images/gallery/ozelenyavane-gradina-sofia-04.jpg",
  "kolko-chesto-da-kosim-trevata":
    "/images/gallery/ozelenyavane-gradina-sofia-04.jpg",
  "kak-raboti-avtomatichna-polivna-sistema":
    "/images/gallery/trevna-plosht-sofia.jpg",
  "treven-chim-ili-zasyavane":
    "/images/gallery/ozelenyavane-gradina-sofia-04.jpg",
};
for (const slug of [
  "zazimyavane-na-polivna-sistema",
  "zashtita-na-rasteniyata-ot-stud",
  "proletno-vazstanovyavane-na-trevni-ploshti",
  "podryazvane-i-grizha-za-zhiv-plet",
]) {
  assert.ok(links.includes(`/bg/blog/${slug}`));
}
for (const path of links) {
  const html = await get(path);
  assert.equal(headingCount(html), 1);
  assert.ok(html.includes("<h2"));
  assert.ok(html.includes(`rel="canonical" href="${origin}${path}"`));
  assert.ok(html.includes('property="og:type" content="article"'));
  const json = [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ]
    .map((match) => JSON.parse(match[1]))
    .find((data) => data["@type"] === "BlogPosting");
  assert.ok(json, `BlogPosting exists for ${path}`);
  assert.equal(json.url, `${origin}${path}`);
  assert.equal(json.inLanguage, "bg");
  assert.equal(json.author.name, "BG GREEN YARD");
  assert.ok(html.includes(json.headline));
  assert.ok(json.articleBody.length > 100);
  const imagePath = new URL(json.image[0]).pathname;
  assert.ok(existsSync(`public${imagePath}`));
  const postSlug = path.split("/").pop();
  if (expectedImages[postSlug])
    assert.equal(imagePath, expectedImages[postSlug]);
  assert.ok(
    blog.includes(imagePath.replaceAll("/", "%2F")),
    "Card uses the same image as the article",
  );
  assert.ok(
    html.includes(`property="og:image" content="${origin}${imagePath}"`),
  );
  if (path.endsWith(slug)) {
    assert.equal(json.headline, title);
    for (const keyword of [
      "снегопочистване София",
      "почистване на сняг",
      "зимна поддръжка на комплекси",
      "почистване на паркинги от сняг",
      "обработка против заледяване",
    ]) {
      assert.ok(json.keywords.includes(keyword));
    }
    assert.ok(html.includes("Заявете оферта"));
  }
}
const sitemap = await get("/sitemap.xml");
for (const path of links) assert.ok(sitemap.includes(`${origin}${path}`));
assert.equal((await fetch(`${base}/bg/blog/not-a-real-post`)).status, 404);
assert.equal(
  (await fetch(`${base}/en/blog`)).status,
  200,
  "English CMS article listing is now supported",
);
console.log(
  "Blog: seasonal placement, /blog redirect, fourteen illustrated posts, H1/H2, canonical, article metadata, JSON-LD, sitemap and 404 checks passed.",
);

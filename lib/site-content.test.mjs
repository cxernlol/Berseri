import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultSiteContent, normalizeSiteContent, validateSiteContentInput } from "./site-content.ts";

const validSlide = {
  id: "slide-1",
  subtitle: "Subjudul",
  title: "Judul slide",
  buttonText: "Lihat katalog",
  buttonLink: "/katalog",
  image: "https://images.unsplash.com/photo-1561181286-d3fee7d55364?auto=format&fit=crop&w=1920&q=85",
  alt: "Buket bunga",
};

function validContent() {
  return {
    heroSlides: [validSlide],
    aboutStoryImage: validSlide.image,
    aboutStoryAlt: "Florist merangkai bunga",
    aboutGallery: [{ id: "gallery-1", image: validSlide.image, alt: "Galeri Karya 1" }],
  };
}

test("accepts validated default site content", () => {
  const result = validateSiteContentInput(defaultSiteContent);
  assert.equal(result.ok, true);
});

test("rejects unsafe slide links and non-image URLs", () => {
  for (const buttonLink of ["javascript:alert(1)", "//evil.example", "/\\evil.example", "https://example.com/a b"]) {
    const result = validateSiteContentInput({ ...validContent(), heroSlides: [{ ...validSlide, buttonLink }] });
    assert.equal(result.ok, false, buttonLink);
  }
  const result = validateSiteContentInput({ ...validContent(), heroSlides: [{ ...validSlide, image: "http://images.unsplash.com/x.jpg" }] });
  assert.equal(result.ok, false);
});

test("normalizes invalid stored entries back to safe defaults", () => {
  const content = normalizeSiteContent({
    heroSlides: [validSlide, { ...validSlide, id: "slide-2", title: "", image: "javascript:alert(1)" }],
    aboutStoryImage: "http://insecure.example/a.jpg",
    aboutGallery: [],
  });
  assert.equal(content.heroSlides.length, 1);
  assert.equal(content.heroSlides[0].id, "slide-1");
  assert.equal(content.aboutStoryImage, defaultSiteContent.aboutStoryImage);
  assert.equal(content.aboutGallery.length, defaultSiteContent.aboutGallery.length);
});

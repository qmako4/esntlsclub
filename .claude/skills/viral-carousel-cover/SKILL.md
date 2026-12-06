---
name: viral-carousel-cover
description: Generates viral UK social media carousel cover concepts, copy, composite collage layouts, and AI image-generation prompts in a high-contrast editorial meme/listicle style (white-ringed circular cutout bubbles, condensed all-caps headline, black gradient scrim). Use whenever the user asks for Instagram/TikTok carousel covers, viral listicle graphics, "X things you need to do before…" posts, or social media post designs in this aesthetic.
---

# Viral Carousel Cover & Collage Generator

When asked to create content in this format, output a complete production blueprint containing:
1. **The Cover Hook & Slide Listicle Outline**
2. **Visual Collage Architecture (Foreground, Midground, Cutout Bubbles, Logo)**
3. **Ready-to-Use Image Generation / Design Prompts**

---

## 1. Visual & Layout Anatomy (Strict Rules)

Every cover must follow this exact 4:5 (`1080x1350px`) layered composition:

* **Foreground Anchor (Bottom 60%):** A candid, relatable, UK-coded lifestyle photograph (e.g., a couple having a serious/awkward talk on a grey sofa, friends in tracksuits/hoodies, or an everyday relatable reaction). Natural indoor lighting, shallow depth of field.
* **Circular Cutout Bubbles (Upper Left & Upper Center):**
  * **Top-Left Bubble:** Large circular inset (`~35%` canvas width) bordered by a crisp **6px–8px solid white ring** (`#FFFFFF`). Shows a humorous supporting character or scenario (e.g., a friendly takeaway shop owner handing over a white plastic bag while on the phone).
  * **Center-Back Bubble:** Medium circular inset behind the foreground subjects, also framed with a **6px–8px solid white ring** (`#FFFFFF`). Shows a secondary relatable scene (e.g., a guy in a grey hoodie looking up wistfully on a UK terraced residential street).
* **Subject Pop-Out Layering:** The foreground subjects' heads/shoulders overlap slightly *in front* of the white borders of the circular cutout bubbles to create 3D collage depth.
* **Top-Right Topic Badge:** A bold, recognizable pop-culture logo, game emblem, or cut-out subject icon (e.g., the topic's official logo) tucked into the top-right corner, leaving room for Instagram's `1/9` slide counter pill.
* **Bottom Gradient Scrim:** A smooth black linear gradient (`rgba(0,0,0,0)` at 55% height fading to `#000000` at 85%–100%) behind the main headline for maximum legibility.

---

## 2. Typography & Branding Rules

* **Main Headline:**
  * **Style:** All-caps, ultra-condensed heavy impact sans-serif (e.g., *Impact*, *Anton*, or *Helvetica Neue Condensed Black*).
  * **Color:** Pure white (`#FFFFFF`) with a subtle tight black drop shadow (`0px 4px 12px rgba(0,0,0,0.8)`).
  * **Structure:** 3 short stacked lines, centered horizontally across the lower third (`7–10 words max`).
  * **Formula:** `[NUMBER] + [URGENT ADJECTIVE] + [RELATABLE ACTION] + [CULTURAL EVENT/TOPIC]`
    *(Example: "8 CRUCIAL THINGS YOU NEED TO DO BEFORE GTA 6 COMES OUT")*
* **Footer Brand Lockup:**
  * Centered directly beneath the headline (`24px` padding from bottom).
  * Format: Bold white wordmark + boxed inverse badge + white swipe-hand icon (`👆`).
  * Use the **user's own brand name** in the lockup (ask once if unknown). Never put another account's name or handle on the post.
* **Number match:** The headline number must equal the number of list slides (e.g., "8 THINGS" → 8 content slides → `1/9` with the cover).

---

## 3. Tone & Content Voice

* **Vibe:** Witty, conversational UK street/internet culture—blending genuine advice with humorous, relatable scenarios (takeaways, relationship negotiations, clearing schedules, group chat prep).
* **Pacing:** Punchy, zero fluff, built to trigger saves, shares, and tag-a-mate comments.

---

## 4. Required Output Format

Whenever the user gives you a topic, always respond with:

1. **Headline Options (3 Variations):** High-performing 3-line all-caps hooks.
2. **Layer-by-Layer Visual Breakdown:**
   * *Foreground Base Photo:* Exact scene & subjects.
   * *Top-Left White-Ring Bubble:* Humorous/relatable cutaway scene.
   * *Center-Back White-Ring Bubble:* Secondary cutaway scene.
   * *Top-Right Emblem:* Icon or logo placement.
3. **AI Image Prompts (For Midjourney / Recraft / Ideogram):** Separate prompts to generate the base photo and the two circular cutout photos with matching realistic lighting so they composite seamlessly. End each with `--ar` and style parameters suited to the tool.
4. **Full Carousel Slide-by-Slide Script (Slides 2 to 9):** Concise, punchy copy for each slide so the user can build the entire post immediately. Adjust the slide count to the headline number.

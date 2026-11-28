# Background music for /christmas

Drop a licensed/royalty-free Christmas instrumental here named exactly:

```
christmas-bgm.mp3
```

That's the path `app/christmas/page.tsx` points its `<audio>` element at
(`/audio/christmas-bgm.mp3`). It's loaded but never autoplays — the page
only starts it on an explicit tap of the speaker button (browsers block
unmuted autoplay anyway, and a shopper probably doesn't want music blasting
unannounced). If the file is missing or fails to load, the button
disappears entirely rather than erroring.

A short (1–3 min), loop-friendly instrumental works best — it's set to
`loop` and a lowered volume (0.35) in code.

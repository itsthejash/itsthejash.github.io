# Josh Hartman — personal site

A lightweight, single-page portfolio built with plain HTML, CSS, and JavaScript. GitHub Pages can serve it directly; there is no build step, backend, or package install.

## Updating the site

- Edit the intro, about, and contact copy in `index.html`.
- Add or update notes in `posts.js`. Each post has a title, an ISO-formatted date, a category, a short excerpt, and an array of body paragraphs. Put new posts at the top of the list. Posts can also include an optional `images` array; images appear after the paragraphs, in the order listed.
- Adjust layout and colors in `styles.css`.

The post renderer uses text content rather than interpreting HTML, so post copy stays simple and is inserted safely into the page.

### Adding post images

Add an object like this to the `posts` array. For a local image, place the file in the repository's `images/` folder and use its path relative to the page. Each image needs a `src` and descriptive `alt` text; `caption` is optional:

```js
{
  title: "A walk after the rain",
  date: "2025-06-08",
  category: "Notes",
  excerpt: "A small reminder to step outside.",
  paragraphs: ["The neighborhood felt different after a little rain."],
  images: [
    {
      src: "images/walk-after-rain.jpg",
      alt: "Rain shining on the leaves along a quiet path",
      caption: "A quiet path close to home."
    },
    {
      src: "https://example.com/photo.jpg",
      alt: "A view across the water"
    }
  ]
}
```

Only local paths and HTTPS image URLs are accepted. Keep text-only posts unchanged; they do not need an `images` field. Use `alt: ""` only when an image is purely decorative.

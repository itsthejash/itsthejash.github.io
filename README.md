# Josh Hartman — personal site

A lightweight, single-page portfolio built with plain HTML, CSS, and JavaScript. GitHub Pages can serve it directly; there is no build step, backend, or package install.

## Updating the site

- Edit the intro copy in `index.html`.
- Add or update posts in `posts.js`. Posts support optional titles and excerpts, an ISO-formatted date, a category/type, and ordered content blocks for paragraphs, images, and links. Put new posts at the top of the list.
- Adjust layout and colors in `styles.css`.

Post text and link labels are rendered as text rather than interpreted as HTML. Image and link destinations are restricted to local paths or safe HTTP(S) URLs.

### Post content format

The archive in `posts.js` is imported from the public `jash.me` post feed. To add a local image, place the file in the repository's `images/` folder and use its path relative to the page. Image `alt` text is required; captions are optional. Video posts can link to their original post when a static embed is unavailable.

```js
{
  date: "2025-06-08",
  title: "A walk after the rain",
  excerpt: [{ text: "The neighborhood felt different after a little rain." }],
  blocks: [
    {
      type: "image",
      src: "images/walk-after-rain.jpg",
      alt: "Rain shining on the leaves along a quiet path",
      caption: "A quiet path close to home."
    },
    {
      type: "link",
      text: "Watch the original video",
      href: "https://jash.me/post/example"
    },
    {
      type: "paragraph",
      content: [
        { text: "A note with a " },
        { text: "source link", href: "https://example.com" },
        { text: "." }
      ]
    },
    {
      type: "image",
      src: "https://example.com/photo.jpg",
      alt: "A view across the water"
    }
  ]
}
```

Legacy `paragraphs` and `images` entries remain supported alongside ordered content blocks.
